import { describe, expect, it } from "vitest";
import {
  getDefaultDrawingSettings,
  getDefaultPropertiesForMode,
  type DrawingSettings,
  type ToolSettingsMap,
} from "../../../src/features/drawing-tools";

const pointSettings: DrawingSettings = getDefaultDrawingSettings("point");
const baseSettings: DrawingSettings = getDefaultDrawingSettings("polygon");
const markerSettings: DrawingSettings = {
  ...baseSettings,
  markerIcon: "star",
};

const settings: ToolSettingsMap = {
  select: baseSettings,
  point: pointSettings,
  marker: markerSettings,
  linestring: baseSettings,
  polygon: baseSettings,
  rectangle: baseSettings,
  "angled-rectangle": baseSettings,
  circle: baseSettings,
  ellipse: baseSettings,
};

describe("default drawing properties", () => {
  it("uses the selected marker icon for new markers", () => {
    expect(getDefaultPropertiesForMode("marker", settings)).toEqual({
      markerIcon: "star",
    });
  });

  it("uses each tool's own saved settings", () => {
    expect(getDefaultPropertiesForMode("point", settings)).toEqual({
      color: pointSettings.color,
      width: 5,
      opacity: 1,
    });
    expect(getDefaultPropertiesForMode("polygon", settings)).toEqual({
      color: baseSettings.color,
      width: 3,
      opacity: 1,
      fillColor: baseSettings.fillColor,
      fillOpacity: 0.2,
    });
  });

  it("uses the active tool settings independently from other tools", () => {
    const customized: ToolSettingsMap = {
      ...settings,
      point: { ...settings.point, color: "#ff0000", width: 9 },
      polygon: { ...settings.polygon, fillColor: "#00ff00" },
    };

    expect(getDefaultPropertiesForMode("point", customized)).toEqual({
      color: "#ff0000",
      width: 9,
      opacity: 1,
    });
    expect(getDefaultPropertiesForMode("polygon", customized)).toEqual({
      color: baseSettings.color,
      width: 3,
      opacity: 1,
      fillColor: "#00ff00",
      fillOpacity: 0.2,
    });
  });
});
