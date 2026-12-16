import { useCallback, useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import { useNavigate } from "react-router";
import type { GeoJSONStoreFeatures } from "terra-draw";
import { useAppDispatch, useAppSelector } from "../../../app/store/hooks";
import {
  resetUi,
  selectPropertiesPanelOpen,
  setPropertiesPanelOpen,
} from "../../../app/store/ui-slice";
import type { GeoJsonFeature } from "../../../entities/map-object";
import { mapObjectApi } from "../../../entities/map-object/api/map-object-api";
import {
  getDefaultPropertiesForMode,
  resetEditor,
  selectActiveTool,
  selectDrawingSettings,
  selectSelectedObjectId,
  setActiveTool,
  setSelectedObjectId,
  type ToolControlAction,
} from "../../../features/drawing-tools";
import {
  MapObjectsSynchronizer,
  createMapObjectsApi,
  removeObjectSyncState,
  resetSyncState,
  setObjectSyncState,
  setSkippedUnsupported,
  toSelectedObjectPresentation,
  toTerraDrawFeature,
  toWriteInput,
  type SelectedObjectPresentation,
  type VisualProperties,
} from "../../../features/map-objects";
import { baseApi } from "../../../shared/api/base-api";
import { Spinner } from "../../../shared/ui/spinner/spinner";
import { MapHeader } from "../../map-header";
import { MapToolbar } from "../../map-toolbar";
import { ObjectPropertiesPanel } from "../../object-properties-panel";
import { TerraDrawController } from "../lib/terra-draw-controller";
import { useMapInstance } from "../model/use-map-instance";
import { useToolControls } from "../model/use-tool-controls";
import { MapControls } from "./map-controls";
import styles from "./map-editor.module.css";

interface MapEditorProps {
  userId: string;
  userEmail: string;
  initialObjects: GeoJsonFeature[];
  onSignOut: () => void;
  isSigningOut: boolean;
}

export function MapEditor({
  userId,
  userEmail,
  initialObjects,
  onSignOut,
  isSigningOut,
}: MapEditorProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const activeTool = useAppSelector(selectActiveTool);
  const drawingSettings = useAppSelector(selectDrawingSettings);
  const selectedObjectId = useAppSelector(selectSelectedObjectId);
  const isPropertiesPanelOpen = useAppSelector(selectPropertiesPanelOpen);

  const controllerRef = useRef<TerraDrawController | null>(null);
  const synchronizerRef = useRef<MapObjectsSynchronizer | null>(null);
  const [isEditorReady, setIsEditorReady] = useState(false);
  const [selectedPresentation, setSelectedPresentation] =
    useState<SelectedObjectPresentation | null>(null);

  const activeToolRef = useRef(activeTool);
  activeToolRef.current = activeTool;
  const drawingSettingsRef = useRef(drawingSettings);
  drawingSettingsRef.current = drawingSettings;
  const selectedObjectIdRef = useRef(selectedObjectId);
  selectedObjectIdRef.current = selectedObjectId;
  const initialObjectsRef = useRef(initialObjects);
  initialObjectsRef.current = initialObjects;

  const stopController = useCallback(() => {
    synchronizerRef.current?.dispose();
    synchronizerRef.current = null;
    controllerRef.current?.stop();
    controllerRef.current = null;
  }, []);

  const refreshSelectedPresentation = useCallback((localId: string | null) => {
    if (!localId) {
      setSelectedPresentation(null);
      return;
    }

    const feature = controllerRef.current?.getFeature(localId);
    setSelectedPresentation(
      feature ? toSelectedObjectPresentation(localId, feature) : null,
    );
  }, []);

  const { containerRef, map, isLoaded, error } = useMapInstance({
    userId,
    beforeDestroy: stopController,
  });

  const handleDeleteSelected = useCallback(() => {
    const localId = selectedObjectIdRef.current;

    if (!localId) {
      return;
    }

    synchronizerRef.current?.deleteObject(localId);
  }, []);

  const handleToolControlAction = useCallback(
    (action: ToolControlAction) => {
      if (action.type === "set-active-tool") {
        controllerRef.current?.setMode(action.tool);
        dispatch(setActiveTool(action.tool));
        return;
      }

      if (action.type === "dismiss-selection") {
        const localId = selectedObjectIdRef.current;

        if (localId) {
          controllerRef.current?.deselectFeature(localId);
        } else {
          dispatch(setPropertiesPanelOpen(false));
        }

        return;
      }

      if (action.type === "delete-selection") {
        handleDeleteSelected();
      }
    },
    [dispatch, handleDeleteSelected],
  );

  useToolControls({
    container:
      map && isEditorReady && typeof map.getContainer === "function"
        ? map.getContainer()
        : null,
    activeTool,
    enabled: isEditorReady,
    onAction: handleToolControlAction,
  });

  useEffect(() => {
    if (!map || !isLoaded) {
      return;
    }

    const controller = new TerraDrawController({
      map,
      markerUrl: "/marker.svg",
      getDefaultProperties: (mode) =>
        getDefaultPropertiesForMode(mode, drawingSettingsRef.current),
      onSelect: (id) => {
        dispatch(setSelectedObjectId(id));
        dispatch(setPropertiesPanelOpen(id !== null));
        refreshSelectedPresentation(id);
      },
      onFinish: (id, _feature, context) => {
        const synchronizer = synchronizerRef.current;

        if (synchronizer) {
          if (context.action === "draw") {
            synchronizer.createFromDraw(id);
          } else {
            synchronizer.markDirty(id);
          }
        }

        if (selectedObjectIdRef.current === id) {
          refreshSelectedPresentation(id);
        }
      },
      onChange: (changedIds, _features, _type, context) => {
        if (context && "origin" in context && context.origin === "api") {
          return;
        }

        const synchronizer = synchronizerRef.current;

        if (synchronizer) {
          for (const id of changedIds) {
            synchronizer.markDirty(id);
          }
        }

        const selectedId = selectedObjectIdRef.current;

        if (selectedId && changedIds.includes(selectedId)) {
          refreshSelectedPresentation(selectedId);
        }
      },
    });

    controllerRef.current = controller;
    controller.start("select");

    const terraDrawFeatures: GeoJSONStoreFeatures[] = [];
    let unsupportedCount = 0;

    for (const dto of initialObjectsRef.current) {
      const converted = toTerraDrawFeature(dto);

      if (converted) {
        terraDrawFeatures.push(converted);
      } else {
        unsupportedCount += 1;
      }
    }

    const { addedIds, rejectedIds } = controller.addFeatures(terraDrawFeatures);

    const synchronizer = new MapObjectsSynchronizer({
      api: createMapObjectsApi(dispatch),
      getPayload: (localId) => {
        const feature = controller.getFeature(localId);
        return feature ? toWriteInput(feature) : null;
      },
      debounceMs: 1000,
      onStatusChange: (localId, status, apiError) => {
        dispatch(
          setObjectSyncState({
            localId,
            status,
            errorMessage: apiError?.message ?? null,
          }),
        );
      },
      onObjectRemoved: (localId, serverId) => {
        controller.removeFeatures([localId]);
        dispatch(removeObjectSyncState(localId));

        if (selectedObjectIdRef.current === localId) {
          dispatch(setSelectedObjectId(null));
          dispatch(setPropertiesPanelOpen(false));
          setSelectedPresentation(null);
        }

        if (serverId) {
          dispatch(
            mapObjectApi.util.updateQueryData("getMapObjects", undefined, (draft) => {
              const index = draft.findIndex((item) => item.id === serverId);

              if (index >= 0) {
                draft.splice(index, 1);
              }
            }),
          );
        }
      },
      onUnauthorized: () => {
        dispatch(resetEditor());
        dispatch(resetSyncState());
        dispatch(resetUi());
        dispatch(baseApi.util.resetApiState());
        navigate("/login", { replace: true });
      },
    });

    synchronizerRef.current = synchronizer;
    synchronizer.registerExisting(addedIds);
    dispatch(setSkippedUnsupported(unsupportedCount + rejectedIds.length));
    setIsEditorReady(true);
    controller.setMode(activeToolRef.current);

    return () => {
      synchronizer.dispose();

      if (synchronizerRef.current === synchronizer) {
        synchronizerRef.current = null;
      }

      controller.stop();

      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }

      setIsEditorReady(false);
      setSelectedPresentation(null);
    };
  }, [map, isLoaded, dispatch, navigate, refreshSelectedPresentation]);

  useEffect(() => {
    if (controllerRef.current && isLoaded && isEditorReady) {
      controllerRef.current.setMode(activeTool);
    }
  }, [activeTool, isLoaded, isEditorReady, map]);

  const handleRetry = useCallback(() => {
    synchronizerRef.current?.retry();
  }, []);

  const handleStyleChange = useCallback(
    (patch: Partial<VisualProperties>) => {
      const localId = selectedObjectIdRef.current;
      const controller = controllerRef.current;

      if (!localId || !controller) {
        return;
      }

      controller.updateFeatureProperties(localId, patch);
      synchronizerRef.current?.markDirty(localId);
      refreshSelectedPresentation(localId);
    },
    [refreshSelectedPresentation],
  );

  return (
    <div className={styles.editor}>
      <div ref={containerRef} className={styles.canvas} aria-label="Interactive world map" />

      {(!isLoaded || !isEditorReady) && !error ? (
        <div className={styles.loading} role="status">
          <Spinner size={18} />
          {isLoaded ? "Loading objects…" : "Loading map…"}
        </div>
      ) : null}

      {error ? (
        <div className={styles.error} role="alert">
          {error}
        </div>
      ) : null}

      <MapHeader
        userEmail={userEmail}
        onSignOut={onSignOut}
        isSigningOut={isSigningOut}
        onRetrySync={handleRetry}
      />

      {isEditorReady ? <MapToolbar /> : null}

      {isEditorReady && selectedPresentation && isPropertiesPanelOpen ? (
        <ObjectPropertiesPanel
          object={selectedPresentation}
          onStyleChange={handleStyleChange}
          onDelete={handleDeleteSelected}
        />
      ) : null}

      {isLoaded && map ? <MapControls map={map} /> : null}
    </div>
  );
}
