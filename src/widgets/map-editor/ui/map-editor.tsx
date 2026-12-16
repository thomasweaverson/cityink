import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJsonFeature } from "../../../entities/map-object";
import { Spinner } from "../../../shared/ui/spinner";
import { MapHeader } from "../../map-header";
import { MapToolbar } from "../../map-toolbar";
import { ObjectPropertiesPanel } from "../../object-properties-panel";
import { useMapEditor } from "../model/use-map-editor";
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
  const {
    containerRef,
    map,
    isLoaded,
    error,
    isEditorReady,
    isPropertiesPanelOpen,
    selectedPresentation,
    handleRetry,
    handleStyleChange,
    handleDeleteSelected,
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
