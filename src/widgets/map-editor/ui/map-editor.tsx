import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJsonFeature } from "../../../entities/map-object";
import { SyncErrorBanner } from "../../../features/map-objects";
import { Spinner } from "../../../shared/ui/spinner";
import { MapHeader } from "../../map-header";
import { MapToolbar } from "../../map-toolbar";
import { ObjectPropertiesPanel } from "../../object-properties-panel";
import { SocialLinks } from "../../social-links";
import { ToolSettingsPanel } from "../../tool-settings-panel";
import { useMapEditor } from "../model/use-map-editor";
import { MapControls } from "./map-controls";
import { VertexMenu } from "./vertex-menu";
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
  const {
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
  } = useMapEditor({ userId, initialObjects });

  return (
    <div className={styles.editor}>
      <div
        ref={containerRef}
        className={styles.canvas}
        role="region"
        aria-label="Interactive world map"
      />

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

      {isEditorReady ? <SyncErrorBanner onRetry={handleRetry} /> : null}

      <MapHeader
        userEmail={userEmail}
        onSignOut={onSignOut}
        isSigningOut={isSigningOut}
        onRetrySync={handleRetry}
      />

      {isEditorReady ? <MapToolbar /> : null}

      {isEditorReady &&
      activeTool === "select" &&
      selectedPresentation &&
      isPropertiesPanelOpen ? (
        <ObjectPropertiesPanel
          object={selectedPresentation}
          onStyleChange={handleStyleChange}
          onReset={() => handleResetStyle(selectedPresentation.geometryType)}
          onDelete={handleDeleteSelected}
        />
      ) : null}

      {isEditorReady && activeTool !== "select" ? <ToolSettingsPanel /> : null}

      {isEditorReady && map && vertexMenu ? (
        <VertexMenu
          map={map}
          vertex={vertexMenu}
          onDelete={handleDeleteVertex}
        />
      ) : null}

      {isLoaded && map ? <MapControls map={map} /> : null}

      <SocialLinks />
    </div>
  );
}
