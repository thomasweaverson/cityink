import { Compass, Home, ZoomIn, ZoomOut } from "lucide-react";
import type { Map as MapLibreMap } from "maplibre-gl";
import { DEFAULT_CAMERA_STATE } from "../../../features/map-camera";
import {
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
} from "../../../shared/config/map";
import { Tooltip } from "../../../shared/ui/tooltip/tooltip";
import styles from "./map-controls.module.css";

interface MapControlsProps {
  map: MapLibreMap;
}

export function MapControls({ map }: MapControlsProps) {
  const zoomIn = () => {
    map.easeTo({
      zoom: Math.min(MAP_MAX_ZOOM, map.getZoom() + 1),
      duration: 200,
    });
  };

  const zoomOut = () => {
    map.easeTo({
      zoom: Math.max(MAP_MIN_ZOOM, map.getZoom() - 1),
      duration: 200,
    });
  };

  const resetNorth = () => {
    map.easeTo({ bearing: 0, duration: 300 });
  };

  const resetView = () => {
    map.easeTo({
      center: DEFAULT_CAMERA_STATE.center,
      zoom: DEFAULT_CAMERA_STATE.zoom,
      bearing: DEFAULT_CAMERA_STATE.bearing,
      pitch: DEFAULT_CAMERA_STATE.pitch,
      duration: 400,
    });
  };

  return (
    <div className={styles.controls} role="group" aria-label="Map navigation">
      <div className={styles.group}>
        <Tooltip content="Zoom in" side="left">
          <button
            type="button"
            className={styles.controlButton}
            aria-label="Zoom in"
            onClick={zoomIn}
          >
            <ZoomIn size={18} aria-hidden="true" />
          </button>
        </Tooltip>
        <Tooltip content="Zoom out" side="left">
          <button
            type="button"
            className={styles.controlButton}
            aria-label="Zoom out"
            onClick={zoomOut}
          >
            <ZoomOut size={18} aria-hidden="true" />
          </button>
        </Tooltip>
      </div>
      <div className={styles.group}>
        <Tooltip content="Reset north" side="left">
          <button
            type="button"
            className={styles.controlButton}
            aria-label="Reset north"
            onClick={resetNorth}
          >
            <Compass size={18} aria-hidden="true" />
          </button>
        </Tooltip>
        <Tooltip content="Reset view" side="left">
          <button
            type="button"
            className={styles.controlButton}
            aria-label="Reset view"
            onClick={resetView}
          >
            <Home size={18} aria-hidden="true" />
          </button>
        </Tooltip>
      </div>
    </div>
  );
}
