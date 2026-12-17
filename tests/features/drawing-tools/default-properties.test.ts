import { describe, expect, it } from "vitest";
import {
  getDefaultPropertiesForMode,
  type DrawingSettings,
} from "../../../src/features/drawing-tools";

const settings: DrawingSettings = {
  color: "#4f46e5",
  width: 3,
  opacity: 1,
  fillColor: "#6366f1",
  fillOpacity: 0.2,
  markerIcon: "star",
};

describe("default drawing properties", () => {
  it("uses the selected marker icon for new markers", () => {
    expect(getDefaultPropertiesForMode("marker", settings)).toEqual({
      markerIcon: "star",
    });
  });

  it("keeps existing defaults for other tools", () => {
    expect(getDefaultPropertiesForMode("point", settings)).toEqual({
      color: "#4f46e5",
      width: 5,
      opacity: 1,
    });
    expect(getDefaultPropertiesForMode("polygon", settings)).toEqual({
      color: "#4f46e5",
      width: 3,
      opacity: 1,
      fillColor: "#6366f1",
      fillOpacity: 0.2,
    });
  });
});
