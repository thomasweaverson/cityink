import type { GeoJSONStoreFeatures, HexColor } from "terra-draw";

export const DEFAULT_COLOR: HexColor = "#4f46e5";
export const DEFAULT_FILL_COLOR: HexColor = "#6366f1";
export const SELECTED_MARKER_WIDTH = 34;
export const SELECTED_MARKER_HEIGHT = 42;

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function isHexColor(value: unknown): value is HexColor {
  return typeof value === "string" && HEX_COLOR_PATTERN.test(value);
}

export function readHexColor(
  feature: GeoJSONStoreFeatures,
  key: string,
  fallback: HexColor,
): HexColor {
  const value: unknown = feature.properties?.[key];
  return isHexColor(value) ? value : fallback;
}

export function readNumber(
  feature: GeoJSONStoreFeatures,
  key: string,
  fallback: number,
  min: number,
  max: number,
): number {
  const value: unknown = feature.properties?.[key];

  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.min(max, Math.max(min, value));
  }

  return fallback;
}
