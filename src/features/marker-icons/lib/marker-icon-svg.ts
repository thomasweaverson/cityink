import type { MarkerIconId } from "../model/marker-icons";
import { MARKER_ICON_GLYPHS } from "./marker-icon-glyphs";

const MARKER_BACKGROUND_PATH =
  "M16 1C8.27 1 3 6.9 3 14c0 8.4 7.3 15.6 11.5 23.1.7 1.2 2.3 1.2 3 0C21.7 29.6 29 22.4 29 14 29 6.9 23.73 1 16 1Z";
const MARKER_BACKGROUND_COLOR = "#3f97e0";
const GLYPH_COLOR = "#ffffff";
const GLYPH_TRANSFORM = "translate(9 6.5) scale(0.583333)";
const GLYPH_STROKE_WIDTH = 2.4;

const markerUrlCache = new Map<MarkerIconId, string>();

function renderMarkerInner(iconId: MarkerIconId): string {
  if (iconId === "map-pin") {
    return `<circle cx="16" cy="13.5" r="4" fill="${GLYPH_COLOR}"/>`;
  }

  return [
    `<g transform="${GLYPH_TRANSFORM}" fill="none" stroke="${GLYPH_COLOR}" stroke-width="${GLYPH_STROKE_WIDTH}" stroke-linecap="round" stroke-linejoin="round">`,
    MARKER_ICON_GLYPHS[iconId],
    "</g>",
  ].join("");
}

function buildMarkerSvg(iconId: MarkerIconId): string {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40">',
    `<path fill="${MARKER_BACKGROUND_COLOR}" d="${MARKER_BACKGROUND_PATH}"/>`,
    renderMarkerInner(iconId),
    "</svg>",
  ].join("");
}

export function getMarkerIconUrl(iconId: MarkerIconId): string {
  const cached = markerUrlCache.get(iconId);

  if (cached) {
    return cached;
  }

  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    buildMarkerSvg(iconId),
  )}`;
  markerUrlCache.set(iconId, url);
  return url;
}
