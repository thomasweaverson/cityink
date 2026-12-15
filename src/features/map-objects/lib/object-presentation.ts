import type { GeoJSONStoreFeatures } from "terra-draw";
import { isToolId, type ToolId } from "../../drawing-tools";
import {
  readVisualStyle,
  type VisualProperties,
} from "./visual-style";

export interface SelectedObjectPresentation {
  localId: string;
  geometryType: "Point" | "LineString" | "Polygon";
  mode: ToolId;
  style: VisualProperties;
}

function resolveFeatureMode(
  feature: GeoJSONStoreFeatures,
  geometryType: "Point" | "LineString" | "Polygon",
): ToolId {
  const storedMode: unknown = feature.properties?.mode;

  if (typeof storedMode === "string" && isToolId(storedMode)) {
    return storedMode;
  }

  if (geometryType === "Point") {
    return feature.properties?.marker === true ? "marker" : "point";
  }

  if (geometryType === "LineString") {
    return "linestring";
  }

  return "polygon";
}

export function toSelectedObjectPresentation(
  localId: string,
  feature: GeoJSONStoreFeatures,
): SelectedObjectPresentation | null {
  const geometryType = feature.geometry.type;

  if (
    geometryType !== "Point" &&
    geometryType !== "LineString" &&
    geometryType !== "Polygon"
  ) {
    return null;
  }

  const mode = resolveFeatureMode(feature, geometryType);
  const properties: Record<string, unknown> = feature.properties ?? {};
  const style = readVisualStyle(properties, geometryType);

  return {
    localId,
    geometryType,
    mode,
    style,
  };
}
