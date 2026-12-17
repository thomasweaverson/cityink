import {
  DEFAULT_MARKER_ICON_ID,
  readMarkerIconId,
  type MarkerIconId,
} from "../../marker-icons";

export type VisualPropertyKey =
  | "color"
  | "width"
  | "opacity"
  | "fillColor"
  | "fillOpacity"
  | "markerIcon";

export interface VisualProperties {
  color: string;
  width: number;
  opacity: number;
  fillColor: string;
  fillOpacity: number;
  markerIcon: MarkerIconId;
}

export type SimpleGeometryType = "Point" | "LineString" | "Polygon";

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export const DEFAULT_STYLE_COLOR = "#4f46e5";
export const DEFAULT_STYLE_FILL_COLOR = "#6366f1";
export const DEFAULT_STYLE_OPACITY = 1;
export const DEFAULT_STYLE_FILL_OPACITY = 0.2;

export function isHexColorString(value: unknown): value is string {
  return typeof value === "string" && HEX_COLOR_PATTERN.test(value);
}

function readNumberProperty(
  properties: Record<string, unknown> | undefined,
  key: string,
  fallback: number,
  min: number,
  max: number,
): number {
  const value = properties?.[key];

  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.min(max, Math.max(min, value));
  }

  return fallback;
}

export function getDefaultVisualStyle(
  geometryType: SimpleGeometryType,
): VisualProperties {
  return {
    color: DEFAULT_STYLE_COLOR,
    width: geometryType === "Point" ? 5 : 3,
    opacity: DEFAULT_STYLE_OPACITY,
    fillColor: DEFAULT_STYLE_FILL_COLOR,
    fillOpacity: DEFAULT_STYLE_FILL_OPACITY,
    markerIcon: DEFAULT_MARKER_ICON_ID,
  };
}

export function readVisualStyle(
  properties: Record<string, unknown> | undefined,
  geometryType: SimpleGeometryType,
): VisualProperties {
  const defaults = getDefaultVisualStyle(geometryType);
  const color = properties?.color;
  const fillColor = properties?.fillColor;

  return {
    color: isHexColorString(color) ? color : defaults.color,
    width: readNumberProperty(
      properties,
      "width",
      defaults.width,
      1,
      geometryType === "Point" ? 40 : 28,
    ),
    opacity: readNumberProperty(properties, "opacity", defaults.opacity, 0, 1),
    fillColor: isHexColorString(fillColor) ? fillColor : defaults.fillColor,
    fillOpacity: readNumberProperty(
      properties,
      "fillOpacity",
      defaults.fillOpacity,
      0,
      1,
    ),
    markerIcon: readMarkerIconId(properties?.markerIcon),
  };
}

export function getWidthFieldLabel(
  geometryType: SimpleGeometryType,
): string {
  if (geometryType === "Point") {
    return "Size";
  }

  if (geometryType === "Polygon") {
    return "Outline width";
  }

  return "Line width";
}

export function getVisualFields(
  geometryType: SimpleGeometryType,
  mode: string,
): VisualPropertyKey[] {
  if (mode === "marker") {
    return ["markerIcon"];
  }

  if (geometryType === "Point") {
    return ["color", "width", "opacity"];
  }

  if (geometryType === "LineString") {
    return ["color", "width", "opacity"];
  }

  return ["color", "width", "opacity", "fillColor", "fillOpacity"];
}
