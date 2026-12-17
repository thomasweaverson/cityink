import type {
  DrawingSettings,
  ToolSettingsMap,
} from "../model/editor-slice";
import { isToolId } from "../model/tools";

export function getDefaultPropertiesForMode(
  mode: string,
  toolSettings: ToolSettingsMap,
): Record<string, string | number | boolean | null> {
  if (!isToolId(mode)) {
    return {};
  }

  const settings: DrawingSettings = toolSettings[mode];

  if (mode === "marker") {
    return {
      markerIcon: settings.markerIcon,
    };
  }

  if (mode === "point") {
    return {
      color: settings.color,
      width: settings.width,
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
