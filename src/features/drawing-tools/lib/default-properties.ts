import type { DrawingSettings } from "../model/editor-slice";

export function getDefaultPropertiesForMode(
  mode: string,
  settings: DrawingSettings,
): Record<string, string | number | boolean | null> {
  if (mode === "marker") {
    return {
      markerIcon: settings.markerIcon,
    };
  }

  if (mode === "point") {
    return {
      color: settings.color,
      width: Math.max(4, Math.round(settings.width) + 2),
      opacity: settings.opacity,
    };
  }

  if (mode === "linestring") {
    return {
      color: settings.color,
      width: settings.width,
      opacity: settings.opacity,
    };
  }

  if (
    mode === "polygon" ||
    mode === "rectangle" ||
    mode === "angled-rectangle" ||
    mode === "circle" ||
    mode === "ellipse"
  ) {
    return {
      color: settings.color,
      width: settings.width,
      opacity: settings.opacity,
      fillColor: settings.fillColor,
      fillOpacity: settings.fillOpacity,
    };
  }

  return {};
}
