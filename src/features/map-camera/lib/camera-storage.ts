import { mapCameraSchema } from "../model/camera-schema";
import { DEFAULT_CAMERA_STATE, type MapCameraState } from "../model/types";

const STORAGE_KEY_PREFIX = "cityink:camera:v1:";

export function getCameraStorageKey(userId: string): string {
  return `${STORAGE_KEY_PREFIX}${userId}`;
}

export function loadCameraState(userId: string): MapCameraState {
  if (typeof window === "undefined") {
    return DEFAULT_CAMERA_STATE;
  }

  const storageKey = getCameraStorageKey(userId);

  try {
    const raw = window.localStorage.getItem(storageKey);

    if (!raw) {
      return DEFAULT_CAMERA_STATE;
    }

    const parsed: unknown = JSON.parse(raw);
    const result = mapCameraSchema.safeParse(parsed);

    if (!result.success) {
      window.localStorage.removeItem(storageKey);
      return DEFAULT_CAMERA_STATE;
    }

    return result.data;
  } catch {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      return DEFAULT_CAMERA_STATE;
    }

    return DEFAULT_CAMERA_STATE;
  }
}

export function saveCameraState(userId: string, state: MapCameraState): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(getCameraStorageKey(userId), JSON.stringify(state));
  } catch {
    return;
  }
}
