import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";
import { useNavigate } from "react-router";
import { useAppDispatch, useAppSelector } from "../../../app/store/hooks";
import {
  resetUi,
  selectPropertiesPanelOpen,
  setPropertiesPanelOpen,
} from "../../../app/store/ui-slice";
import type { GeoJsonFeature } from "../../../entities/map-object";
import {
  getDefaultPropertiesForMode,
  resetEditor,
  selectActiveTool,
  selectToolSettings,
  selectSelectedObjectId,
  setActiveTool,
  setSelectedObjectId,
  type ToolControlAction,
  type ToolId,
} from "../../../features/drawing-tools";
import {
  createAuthNoticeState,
  SESSION_EXPIRED_NOTICE,
} from "../../../features/auth";
import {
  MapObjectsSynchronizer,
  createMapObjectsApi,
  getDefaultVisualStyle,
  removeMapObjectFromCache,
  removeObjectSyncState,
  resetSyncState,
  setObjectSyncState,
  setSkippedUnsupported,
  toSelectedObjectPresentation,
  toWriteInput,
  type SelectedObjectPresentation,
  type VisualProperties,
} from "../../../features/map-objects";
import { baseApi } from "../../../shared/api/base-api";
import { getApiErrorUserMessage } from "../../../shared/api/api-error-user-message";
import { TerraDrawController } from "../lib/terra-draw-controller";
import { toInitialTerraDrawFeatures } from "../lib/initial-features";
import { useMapInstance } from "./use-map-instance";
import { useToolControls } from "./use-tool-controls";
import {
  useVertexMenu,
  type VertexMenuState,
} from "./use-vertex-menu";

interface UseMapEditorOptions {
  userId: string;
  initialObjects: GeoJsonFeature[];
}

interface UseMapEditorResult {
  containerRef: RefObject<HTMLDivElement | null>;
  map: MapLibreMap | null;
  isLoaded: boolean;
  error: string | null;
  isEditorReady: boolean;
  activeTool: ToolId;
  isPropertiesPanelOpen: boolean;
  selectedPresentation: SelectedObjectPresentation | null;
  vertexMenu: VertexMenuState | null;
  handleRetry: () => void;
  handleStyleChange: (patch: Partial<VisualProperties>) => void;
  handleResetStyle: (
    geometryType: SelectedObjectPresentation["geometryType"],
  ) => void;
  handleDeleteSelected: () => void;
  handleDeleteVertex: () => void;
}

export function useMapEditor({
  userId,
  initialObjects,
}: UseMapEditorOptions): UseMapEditorResult {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const activeTool = useAppSelector(selectActiveTool);
  const toolSettings = useAppSelector(selectToolSettings);
  const selectedObjectId = useAppSelector(selectSelectedObjectId);
  const isPropertiesPanelOpen = useAppSelector(selectPropertiesPanelOpen);

  const controllerRef = useRef<TerraDrawController | null>(null);
  const synchronizerRef = useRef<MapObjectsSynchronizer | null>(null);
  const [selectedPresentation, setSelectedPresentation] =
    useState<SelectedObjectPresentation | null>(null);

  const activeToolRef = useRef(activeTool);
  const toolSettingsRef = useRef(toolSettings);
  const selectedObjectIdRef = useRef(selectedObjectId);
  const initialObjectsRef = useRef(initialObjects);

  useEffect(() => {
    activeToolRef.current = activeTool;
    toolSettingsRef.current = toolSettings;
    selectedObjectIdRef.current = selectedObjectId;
    initialObjectsRef.current = initialObjects;
  }, [activeTool, toolSettings, selectedObjectId, initialObjects]);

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
  const isEditorReady = isLoaded && map !== null;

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

      if (action.type === "finish-drawing-or-return-to-select") {
        if (controllerRef.current?.finishCurrentDrawing()) {
          return;
        }

        controllerRef.current?.setMode("select");
        dispatch(setActiveTool("select"));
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

  const mapContainer =
    map && isEditorReady && typeof map.getContainer === "function"
      ? map.getContainer()
      : null;

  useToolControls({
    container: mapContainer,
    activeTool,
    enabled: isEditorReady,
    onAction: handleToolControlAction,
  });

  const getController = useCallback(() => controllerRef.current, []);

  const { vertexMenu, handleDeleteVertex } = useVertexMenu({
    container: mapContainer,
    activeTool,
    selectedObjectId,
    enabled: isEditorReady,
    getController,
  });

  useEffect(() => {
    if (!map || !isLoaded) {
      return;
    }

    const controller = new TerraDrawController({
      map,
      getDefaultProperties: (mode) =>
        getDefaultPropertiesForMode(mode, toolSettingsRef.current),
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

    const initialFeatures = toInitialTerraDrawFeatures(initialObjectsRef.current);
    const { addedIds, rejectedIds } = controller.addFeatures(
      initialFeatures.features,
    );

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
            errorMessage: apiError ? getApiErrorUserMessage(apiError) : null,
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
          removeMapObjectFromCache(dispatch, serverId);
        }
      },
      onUnauthorized: () => {
        dispatch(resetEditor());
        dispatch(resetSyncState());
        dispatch(resetUi());
        dispatch(baseApi.util.resetApiState());
        navigate("/login", {
          replace: true,
          state: createAuthNoticeState(SESSION_EXPIRED_NOTICE),
        });
      },
    });

    synchronizerRef.current = synchronizer;
    synchronizer.registerExisting(addedIds);
    dispatch(setSkippedUnsupported(initialFeatures.unsupportedCount + rejectedIds.length));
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

  const handleResetStyle = useCallback(
    (geometryType: SelectedObjectPresentation["geometryType"]) => {
      handleStyleChange(getDefaultVisualStyle(geometryType));
    },
    [handleStyleChange],
  );

  return {
    containerRef,
    map,
    isLoaded,
    error,
    isEditorReady,
    activeTool,
    isPropertiesPanelOpen,
    selectedPresentation,
    vertexMenu,
    handleRetry,
    handleStyleChange,
    handleResetStyle,
    handleDeleteSelected,
    handleDeleteVertex,
  };
}
