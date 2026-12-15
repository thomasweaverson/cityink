import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_CAMERA_STATE,
  getCameraStorageKey,
  loadCameraState,
  saveCameraState,
} from "../../../src/features/map-camera";

beforeEach(() => {
  window.localStorage.clear();
});

describe("camera storage", () => {
  it("returns the default camera when nothing is stored", () => {
    expect(loadCameraState("user-1")).toEqual(DEFAULT_CAMERA_STATE);
  });

  it("saves and restores camera state per user", () => {
    const camera = {
      center: [13.405, 52.52] as [number, number],
      zoom: 6.5,
      bearing: 15,
      pitch: 0,
    };

    saveCameraState("user-1", camera);

    expect(loadCameraState("user-1")).toEqual(camera);
    expect(loadCameraState("user-2")).toEqual(DEFAULT_CAMERA_STATE);
    expect(window.localStorage.getItem(getCameraStorageKey("user-1"))).toBeTruthy();
  });

  it("falls back to default and removes corrupted state", () => {
    window.localStorage.setItem(getCameraStorageKey("user-1"), "{not-json");

    expect(loadCameraState("user-1")).toEqual(DEFAULT_CAMERA_STATE);
    expect(window.localStorage.getItem(getCameraStorageKey("user-1"))).toBeNull();
  });

  it("rejects out-of-range camera values", () => {
    window.localStorage.setItem(
      getCameraStorageKey("user-1"),
      JSON.stringify({
        center: [10, 20],
        zoom: 40,
        bearing: 0,
        pitch: 0,
      }),
    );

    expect(loadCameraState("user-1")).toEqual(DEFAULT_CAMERA_STATE);
  });
});
