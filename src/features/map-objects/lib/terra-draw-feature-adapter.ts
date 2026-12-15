import type { GeoJSONStoreFeatures } from "terra-draw";
import type {
  GeoJsonFeature,
  GeoJsonGeometry,
  GeoJsonLineString,
  GeoJsonPoint,
  GeoJsonPolygon,
  GeoJsonPosition,
  JsonObject,
  JsonValue,
  MapObjectWriteInput,
} from "../../../entities/map-object";

type SimpleGeoJsonGeometry = GeoJsonPoint | GeoJsonLineString | GeoJsonPolygon;
import { isToolId, type ToolId } from "../../drawing-tools";

const INTERNAL_PROPERTY_KEYS = new Set<string>([
  "selected",
  "midPoint",
  "selectionPoint",
  "selectionPointFeatureId",
  "closingPoint",
  "snappingPoint",
  "coordinatePoint",
  "coordinatePointFeatureId",
  "coordinatePointIds",
  "currentlyDrawing",
  "edited",
  "provisionalCoordinateCount",
  "committedCoordinateCount",
  "zIndex",
  "pointColor",
  "pointWidth",
  "pointOpacity",
  "pointOutlineColor",
  "pointOutlineWidth",
  "pointOutlineOpacity",
  "lineStringColor",
  "lineStringWidth",
  "lineStringOpacity",
  "lineStringDash",
  "polygonFillColor",
  "polygonFillOpacity",
  "polygonOutlineColor",
  "polygonOutlineWidth",
  "polygonOutlineOpacity",
  "markerUrl",
  "markerWidth",
  "markerHeight",
  "markerAnchor",
  "markerId",
  "selectedPointColor",
  "selectedPointWidth",
  "selectedPointOpacity",
  "selectedPointOutlineColor",
  "selectedPointOutlineWidth",
  "selectedPointOutlineOpacity",
  "selectedMarkerUrl",
  "selectedMarkerWidth",
  "selectedMarkerHeight",
  "selectedMarkerAnchor",
  "selectedLineStringColor",
  "selectedLineStringWidth",
  "selectedLineStringOpacity",
  "selectedLineStringDash",
  "selectedPolygonColor",
  "selectedPolygonFillOpacity",
  "selectedPolygonOutlineColor",
  "selectedPolygonOutlineOpacity",
  "selectedPolygonOutlineWidth",
  "selectionPointWidth",
  "selectionPointColor",
  "selectionPointOpacity",
  "selectionPointOutlineColor",
  "selectionPointOutlineWidth",
  "selectionPointOutlineOpacity",
  "midPointColor",
  "midPointOpacity",
  "midPointOutlineColor",
  "midPointWidth",
  "midPointOutlineWidth",
  "midPointOutlineOpacity",
  "closingPointColor",
  "closingPointWidth",
  "closingPointOpacity",
  "closingPointOutlineColor",
  "closingPointOutlineWidth",
  "closingPointOutlineOpacity",
  "snappingPointColor",
  "snappingPointWidth",
  "snappingPointOpacity",
  "snappingPointOutlineColor",
  "snappingPointOutlineWidth",
  "snappingPointOutlineOpacity",
  "coordinatePointColor",
  "coordinatePointWidth",
  "coordinatePointOpacity",
  "coordinatePointOutlineColor",
  "coordinatePointOutlineWidth",
  "coordinatePointOutlineOpacity",
  "editedPointColor",
  "editedPointWidth",
  "editedPointOpacity",
  "editedPointOutlineColor",
  "editedPointOutlineWidth",
  "editedPointOutlineOpacity",
]);

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const MODE_BY_GEOMETRY: Record<string, ToolId[]> = {
  Point: ["point", "marker"],
  LineString: ["linestring", "polyline"],
  Polygon: [
    "polygon",
    "rectangle",
    "angled-rectangle",
    "circle",
    "ellipse",
    "polyline",
  ],
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function sanitizeJsonValue(value: unknown, depth: number): JsonValue | undefined {
  if (depth > 10) {
    return undefined;
  }

  if (value === null || typeof value === "string" || typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }

  if (Array.isArray(value)) {
    const result: JsonValue[] = [];

    for (const item of value) {
      const sanitized = sanitizeJsonValue(item, depth + 1);
      result.push(sanitized === undefined ? null : sanitized);
    }

    return result;
  }

  if (isPlainObject(value)) {
    const result: JsonObject = {};

    for (const [key, item] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(key)) {
        continue;
      }

      const sanitized = sanitizeJsonValue(item, depth + 1);

      if (sanitized !== undefined) {
        result[key] = sanitized;
      }
    }

    return result;
  }

  return undefined;
}

function toPosition(value: unknown): GeoJsonPosition | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const longitude: unknown = value[0];
  const latitude: unknown = value[1];

  if (
    typeof longitude !== "number" ||
    typeof latitude !== "number" ||
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude) ||
    longitude < -180 ||
    longitude > 180 ||
    latitude < -90 ||
    latitude > 90
  ) {
    return null;
  }

  return [longitude, latitude];
}

function toLine(value: unknown): GeoJsonPosition[] | null {
  if (!Array.isArray(value) || value.length < 2) {
    return null;
  }

  const positions: GeoJsonPosition[] = [];

  for (const item of value) {
    const position = toPosition(item);

    if (!position) {
      return null;
    }

    positions.push(position);
  }

  return positions;
}

function toRing(value: unknown): GeoJsonPosition[] | null {
  const positions = toLine(value);

  if (!positions || positions.length < 3) {
    return null;
  }

  const first = positions[0];
  const last = positions[positions.length - 1];

  if (!first || !last) {
    return null;
  }

  if (first[0] !== last[0] || first[1] !== last[1]) {
    positions.push([first[0], first[1]]);
  }

  return positions.length >= 4 ? positions : null;
}

function toPolygon(value: unknown): GeoJsonPosition[][] | null {
  if (!Array.isArray(value) || value.length < 1) {
    return null;
  }

  const rings: GeoJsonPosition[][] = [];

  for (const item of value) {
    const ring = toRing(item);

    if (!ring) {
      return null;
    }

    rings.push(ring);
  }

  return rings;
}

export function normalizeGeometryForBackend(
  geometry: GeoJsonGeometry | unknown,
): SimpleGeoJsonGeometry | null {
  if (!isPlainObject(geometry) || typeof geometry.type !== "string") {
    return null;
  }

  if (geometry.type === "Point") {
    const position = toPosition(geometry.coordinates);
    return position ? { type: "Point", coordinates: position } : null;
  }

  if (geometry.type === "LineString") {
    const coordinates = toLine(geometry.coordinates);
    return coordinates ? { type: "LineString", coordinates } : null;
  }

  if (geometry.type === "Polygon") {
    const coordinates = toPolygon(geometry.coordinates);
    return coordinates ? { type: "Polygon", coordinates } : null;
  }

  return null;
}

export function sanitizeFeatureProperties(
  source: Record<string, unknown>,
): JsonObject {
  const result: JsonObject = {};

  for (const [key, value] of Object.entries(source)) {
    if (INTERNAL_PROPERTY_KEYS.has(key) || FORBIDDEN_KEYS.has(key)) {
      continue;
    }

    if (key === "marker") {
      if (value === true) {
        result.marker = true;
      }
      continue;
    }

    if (key === "mode") {
      if (typeof value === "string" && isToolId(value)) {
        result.mode = value;
      }
      continue;
    }

    const sanitized = sanitizeJsonValue(value, 0);

    if (sanitized !== undefined) {
      result[key] = sanitized;
    }
  }

  const mode = result.mode;

  if (typeof mode === "string" && mode === "marker") {
    result.marker = true;
  }

  return result;
}

export function toWriteInput(
  feature: GeoJSONStoreFeatures,
): MapObjectWriteInput | null {
  const geometry = normalizeGeometryForBackend(feature.geometry);

  if (!geometry) {
    return null;
  }

  const properties = sanitizeFeatureProperties(feature.properties ?? {});
  const mode = feature.properties?.mode;

  if (typeof mode === "string" && isToolId(mode)) {
    properties.mode = mode;
  }

  if (properties.mode === "marker") {
    properties.marker = true;
  }

  return { geometry, properties };
}

function resolveMode(
  geometryType: SimpleGeoJsonGeometry["type"],
  properties: JsonObject,
): ToolId {
  const allowedModes = MODE_BY_GEOMETRY[geometryType] ?? [];
  const storedMode = properties.mode;

  if (
    typeof storedMode === "string" &&
    isToolId(storedMode) &&
    allowedModes.includes(storedMode)
  ) {
    return storedMode;
  }

  if (geometryType === "Point") {
    return properties.marker === true ? "marker" : "point";
  }

  if (geometryType === "LineString") {
    return "linestring";
  }

  return "polygon";
}

export function toTerraDrawFeature(
  feature: GeoJsonFeature,
): GeoJSONStoreFeatures | null {
  if (
    feature.geometry.type === "MultiPoint" ||
    feature.geometry.type === "MultiLineString" ||
    feature.geometry.type === "MultiPolygon"
  ) {
    return null;
  }

  const geometry = normalizeGeometryForBackend(feature.geometry);

  if (!geometry) {
    return null;
  }

  const properties = sanitizeFeatureProperties(feature.properties);
  const mode = resolveMode(geometry.type, properties);

  properties.mode = mode;

  if (mode === "marker") {
    properties.marker = true;
  }

  return {
    type: "Feature",
    id: feature.id,
    geometry,
    properties,
  };
}
