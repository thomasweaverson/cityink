import { useEffect, useRef, useState, type RefObject } from "react";
import maplibregl, { type Map as MapLibreMap } from "maplibre-gl";
import {
  loadCameraState,
  saveCameraState,
  type MapCameraState,
} from "../../../features/map-camera";
import {
  MAP_CAMERA_SAVE_DEBOUNCE_MS,
  MAP_MAX_PITCH,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
} from "../../../shared/config/map";
import { OSM_STYLE } from "../../../shared/config/map-style";
import { enableRightButtonPan } from "../lib/right-button-pan";

interface UseMapInstanceOptions {
  userId: string;
  beforeDestroy?: () => void;
}

interface UseMapInstanceResult {
  containerRef: RefObject<HTMLDivElement | null>;
  map: MapLibreMap | null;
  isLoaded: boolean;
  error: string | null;
}

function readCameraFromMap(map: MapLibreMap): MapCameraState {
  const center = map.getCenter();

  return {
    center: [center.lng, center.lat],
    zoom: map.getZoom(),
    bearing: map.getBearing(),
    pitch: map.getPitch(),
  };
}

export function useMapInstance({
  userId,
  beforeDestroy,
}: UseMapInstanceOptions): UseMapInstanceResult {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const beforeDestroyRef = useRef(beforeDestroy);

  useEffect(() => {
    beforeDestroyRef.current = beforeDestroy;
  }, [beforeDestroy]);

  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;

    if (!container || !userId) {
      return;
    }

    const initialCamera = loadCameraState(userId);
    let mapInstance: MapLibreMap;
    let cancelled = false;

    try {
      mapInstance = new maplibregl.Map({
        container,
        style: OSM_STYLE,
        center: initialCamera.center,
        zoom: initialCamera.zoom,
        bearing: initialCamera.bearing,
        pitch: initialCamera.pitch,
        minZoom: MAP_MIN_ZOOM,
        maxZoom: MAP_MAX_ZOOM,
        maxPitch: MAP_MAX_PITCH,
        dragRotate: false,
      });
    } catch {
      queueMicrotask(() => {
        if (!cancelled) {
          setError("Unable to initialize the map. Your browser may not support WebGL.");
        }
      });
      return () => {
        cancelled = true;
      };
    }

    const disableRightButtonPan = enableRightButtonPan(mapInstance);

    let latestCamera: MapCameraState | null = null;
    let saveTimer: number | undefined;

    const persistCamera = () => {
      if (latestCamera) {
        saveCameraState(userId, latestCamera);
      }
    };

    const handleLoad = () => {
      if (cancelled) {
        return;
      }

      setIsLoaded(true);
      setMap(mapInstance);
      setError(null);
    };

    const handleMoveEnd = () => {
      latestCamera = readCameraFromMap(mapInstance);
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(persistCamera, MAP_CAMERA_SAVE_DEBOUNCE_MS);
    };

    mapInstance.once("load", handleLoad);
    mapInstance.on("moveend", handleMoveEnd);

    const resizeObserver = new ResizeObserver(() => {
      mapInstance.resize();
    });
    resizeObserver.observe(container);

    return () => {
      cancelled = true;
      window.clearTimeout(saveTimer);

      if (latestCamera) {
        persistCamera();
      }

      beforeDestroyRef.current?.();

      resizeObserver.disconnect();
      disableRightButtonPan();
      mapInstance.off("load", handleLoad);
      mapInstance.off("moveend", handleMoveEnd);
      mapInstance.remove();
      setMap(null);
      setIsLoaded(false);
    };
  }, [userId]);

  return { containerRef, map, isLoaded, error };
}
