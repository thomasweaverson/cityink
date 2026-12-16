import type { GeoJSONStoreFeatures } from "terra-draw";
import type {
  GeoJsonFeature,
  JsonObject,
  MapObjectWriteInput,
} from "../../../entities/map-object";
import { isToolId, type ToolId } from "../../drawing-tools";
import { sanitizeFeatureProperties } from "./feature-property-sanitization";
import {
  normalizeGeometryForBackend,
  type SimpleGeoJsonGeometry,
} from "./geometry-normalization";

const MODE_BY_GEOMETRY: Record<SimpleGeoJsonGeometry["type"], readonly ToolId[]> = {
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

function resolveMode(
  geometryType: SimpleGeoJsonGeometry["type"],
  properties: JsonObject,
): ToolId {
  const allowedModes = MODE_BY_GEOMETRY[geometryType];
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
