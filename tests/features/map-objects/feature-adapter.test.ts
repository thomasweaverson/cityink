import { describe, expect, it } from "vitest";
import type { GeoJSONStoreFeatures } from "terra-draw";
import type { GeoJsonFeature } from "../../../src/entities/map-object";
import {
  normalizeGeometryForBackend,
  sanitizeFeatureProperties,
  toTerraDrawFeature,
  toWriteInput,
} from "../../../src/features/map-objects";

function makeStoreFeature(
  geometry: GeoJSONStoreFeatures["geometry"],
  properties: GeoJSONStoreFeatures["properties"],
): GeoJSONStoreFeatures {
  return { type: "Feature", id: "feature-1", geometry, properties };
}

describe("terra draw feature adapter", () => {
  it("strips Terra Draw internal properties and preserves user properties", () => {
    const feature = makeStoreFeature(
      { type: "Point", coordinates: [13.405, 52.52] },
      {
        mode: "point",
        color: "#e74c3c",
        width: 6,
        opacity: 0.9,
        selected: true,
        pointColor: "#4f46e5",
        pointWidth: 9,
        pointOutlineColor: "#ffffff",
        zIndex: 20,
        currentlyDrawing: false,
      },
    );

    const result = toWriteInput(feature);

    expect(result).toEqual({
      geometry: { type: "Point", coordinates: [13.405, 52.52] },
      properties: {
        mode: "point",
        color: "#e74c3c",
        width: 6,
        opacity: 0.9,
      },
    });
  });

  it("strips nested internal selection keys and preserves marker metadata", () => {
    const feature = makeStoreFeature(
      { type: "Point", coordinates: [2.3522, 48.8566] },
      {
        mode: "marker",
        marker: true,
        selected: true,
        markerId: "marker-123",
        markerAnchor: "bottom",
      },
    );

    const result = toWriteInput(feature);

    expect(result).toEqual({
      geometry: { type: "Point", coordinates: [2.3522, 48.8566] },
      properties: {
        mode: "marker",
        marker: true,
      },
    });
  });

  it("normalizes coordinates to 2D and closes polygon rings", () => {
    expect(
      normalizeGeometryForBackend({
        type: "Point",
        coordinates: [13.405, 52.52, 120],
      }),
    ).toEqual({ type: "Point", coordinates: [13.405, 52.52] });

    expect(
      normalizeGeometryForBackend({
        type: "Polygon",
        coordinates: [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
        ],
      }),
    ).toEqual({
      type: "Polygon",
      coordinates: [
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
          [0, 0],
        ],
      ],
    });
  });

  it("rejects invalid coordinates and unsupported geometries", () => {
    expect(
      normalizeGeometryForBackend({ type: "Point", coordinates: [200, 10] }),
    ).toBeNull();
    expect(
      normalizeGeometryForBackend({ type: "Point", coordinates: [10, -95] }),
    ).toBeNull();
    expect(
      normalizeGeometryForBackend({
        type: "LineString",
        coordinates: [[1, 2]],
      }),
    ).toBeNull();
    expect(
      normalizeGeometryForBackend({
        type: "MultiPoint",
        coordinates: [[1, 2]],
      }),
    ).toBeNull();
  });

  it("converts stored features to Terra Draw features with a mode", () => {
    const feature: GeoJsonFeature = {
      type: "Feature",
      id: "server-id-1",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [13, 52],
            [14, 52],
            [14, 53],
            [13, 53],
            [13, 52],
          ],
        ],
      },
      properties: { mode: "rectangle", color: "#111111", fillOpacity: 0.4 },
    };

    const converted = toTerraDrawFeature(feature);

    expect(converted).toEqual({
      type: "Feature",
      id: "server-id-1",
      geometry: feature.geometry,
      properties: {
        mode: "rectangle",
        color: "#111111",
        fillOpacity: 0.4,
      },
    });
  });

  it("infers fallback modes and preserves marker flag", () => {
    const marker: GeoJsonFeature = {
      type: "Feature",
      id: "marker-1",
      geometry: { type: "Point", coordinates: [1, 2] },
      properties: { marker: true },
    };

    expect(toTerraDrawFeature(marker)?.properties).toEqual({
      marker: true,
      mode: "marker",
    });

    const polygon: GeoJsonFeature = {
      type: "Feature",
      id: "polygon-1",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 0],
          ],
        ],
      },
      properties: {},
    };

    expect(toTerraDrawFeature(polygon)?.properties).toEqual({ mode: "polygon" });
  });

  it("preserves valid marker icons and drops invalid ones", () => {
    const validMarker = makeStoreFeature(
      { type: "Point", coordinates: [1, 2] },
      { mode: "marker", marker: true, markerIcon: "paw-print" },
    );

    expect(toWriteInput(validMarker)).toEqual({
      geometry: { type: "Point", coordinates: [1, 2] },
      properties: {
        mode: "marker",
        marker: true,
        markerIcon: "paw-print",
      },
    });
    const storedMarker: GeoJsonFeature = {
      type: "Feature",
      id: "marker-1",
      geometry: { type: "Point", coordinates: [1, 2] },
      properties: { mode: "marker", marker: true, markerIcon: "paw-print" },
    };
    expect(toTerraDrawFeature(storedMarker)?.properties).toEqual({
      mode: "marker",
      marker: true,
      markerIcon: "paw-print",
    });

    const invalidMarker = makeStoreFeature(
      { type: "Point", coordinates: [1, 2] },
      { mode: "marker", marker: true, markerIcon: "not-an-icon" },
    );

    expect(toWriteInput(invalidMarker)?.properties).toEqual({
      mode: "marker",
      marker: true,
    });
  });

  it("returns null for multi geometries that Terra Draw cannot load", () => {
    const multi: GeoJsonFeature = {
      type: "Feature",
      id: "multi-1",
      geometry: { type: "MultiPoint", coordinates: [[1, 2]] },
      properties: {},
    };

    expect(toTerraDrawFeature(multi)).toBeNull();
  });

  it("removes forbidden keys from properties", () => {
    const sanitized = sanitizeFeatureProperties({
      color: "#ffffff",
      constructor: "bad",
      prototype: "bad",
      nested: { __proto__: null, ok: true },
    });

    expect(sanitized).toEqual({
      color: "#ffffff",
      nested: { ok: true },
    });
  });
});
