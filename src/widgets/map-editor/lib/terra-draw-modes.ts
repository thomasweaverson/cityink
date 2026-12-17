import {
  TerraDrawAngledRectangleMode,
  TerraDrawCircleMode,
  TerraDrawEllipseMode,
  TerraDrawLineStringMode,
  TerraDrawMarkerMode,
  TerraDrawPointMode,
  TerraDrawPolygonMode,
  TerraDrawRectangleMode,
  TerraDrawSelectMode,
  type GeoJSONStoreFeatures,
  type HexColor,
} from "terra-draw";
import {
  getMarkerIconUrl,
  readMarkerIconId,
} from "../../../features/marker-icons";
import {
  DEFAULT_COLOR,
  DEFAULT_FILL_COLOR,
  readHexColor,
  readNumber,
  SELECTED_MARKER_HEIGHT,
  SELECTED_MARKER_WIDTH,
} from "./terra-draw-style";

export const DRAWING_FINISH_KEY = "Enter";

export function createTerraDrawModes() {
  const readMarkerUrl = (feature: GeoJSONStoreFeatures): string =>
    getMarkerIconUrl(readMarkerIconId(feature.properties?.markerIcon));
  const readColor = (feature: GeoJSONStoreFeatures): HexColor =>
    readHexColor(feature, "color", DEFAULT_COLOR);
  const readFillColor = (feature: GeoJSONStoreFeatures): HexColor =>
    readHexColor(feature, "fillColor", DEFAULT_FILL_COLOR);
  const readOpacity = (feature: GeoJSONStoreFeatures): number =>
    readNumber(feature, "opacity", 1, 0, 1);
  const readWidth = (feature: GeoJSONStoreFeatures): number =>
    readNumber(feature, "width", 3, 1, 28);
  const readFillOpacity = (feature: GeoJSONStoreFeatures): number =>
    readNumber(feature, "fillOpacity", 0.2, 0, 1);
  const readPointWidth = (feature: GeoJSONStoreFeatures): number =>
    readNumber(feature, "width", 5, 2, 40);

  const pointMode = new TerraDrawPointMode({
    styles: {
      pointColor: readColor,
      pointOpacity: readOpacity,
      pointWidth: readPointWidth,
      pointOutlineColor: "#ffffff",
      pointOutlineWidth: 2,
      pointOutlineOpacity: 1,
    },
  });

  const markerMode = new TerraDrawMarkerMode({
    styles: {
      markerUrl: readMarkerUrl,
      markerWidth: 30,
      markerHeight: 38,
      markerAnchor: "bottom",
    },
  });

  const lineStyles = {
    lineStringColor: readColor,
    lineStringOpacity: readOpacity,
    lineStringWidth: readWidth,
  };

  const polygonStyles = {
    fillColor: readFillColor,
    fillOpacity: readFillOpacity,
    outlineColor: readColor,
    outlineOpacity: readOpacity,
    outlineWidth: readWidth,
  };

  const lineStringMode = new TerraDrawLineStringMode({
    styles: lineStyles,
    keyEvents: { cancel: null, finish: DRAWING_FINISH_KEY },
  });

  const polygonMode = new TerraDrawPolygonMode({
    styles: polygonStyles,
    keyEvents: { cancel: null, finish: DRAWING_FINISH_KEY },
  });
  const rectangleMode = new TerraDrawRectangleMode({ styles: polygonStyles });
  const angledRectangleMode = new TerraDrawAngledRectangleMode({
    styles: polygonStyles,
  });
  const circleMode = new TerraDrawCircleMode({ styles: polygonStyles });
  const ellipseMode = new TerraDrawEllipseMode({ styles: polygonStyles });

  const selectMode = new TerraDrawSelectMode({
    keyEvents: null,
    flags: {
      point: { feature: { draggable: true } },
      marker: { feature: { draggable: true } },
      linestring: {
        feature: {
          draggable: true,
          coordinates: {
            draggable: true,
            midpoints: { draggable: true },
          },
        },
      },
      polygon: {
        feature: {
          draggable: true,
          coordinates: {
            draggable: true,
            midpoints: { draggable: true },
          },
        },
      },
      rectangle: {
        feature: {
          draggable: true,
          coordinates: { draggable: true },
        },
      },
      "angled-rectangle": {
        feature: {
          draggable: true,
          coordinates: { draggable: true },
        },
      },
      circle: {
        feature: {
          draggable: true,
          coordinates: { draggable: true },
        },
      },
      ellipse: {
        feature: {
          draggable: true,
          coordinates: { draggable: true },
        },
      },
    },
    styles: {
      selectedPointColor: readColor,
      selectedPointWidth: readPointWidth,
      selectedPointOpacity: readOpacity,
      selectedPointOutlineColor: "#ffffff",
      selectedPointOutlineWidth: 2,
      selectedPointOutlineOpacity: 1,
      selectedMarkerUrl: readMarkerUrl,
      selectedMarkerWidth: SELECTED_MARKER_WIDTH,
      selectedMarkerHeight: SELECTED_MARKER_HEIGHT,
      selectedMarkerAnchor: "bottom",
      selectedLineStringColor: readColor,
      selectedLineStringWidth: readWidth,
      selectedLineStringOpacity: readOpacity,
      selectedPolygonColor: readFillColor,
      selectedPolygonFillOpacity: readFillOpacity,
      selectedPolygonOutlineColor: readColor,
      selectedPolygonOutlineWidth: readWidth,
      selectedPolygonOutlineOpacity: readOpacity,
      selectionPointColor: "#ffffff",
      selectionPointWidth: 7,
      selectionPointOpacity: 1,
      selectionPointOutlineColor: "#4f46e5",
      selectionPointOutlineWidth: 3,
      selectionPointOutlineOpacity: 1,
      midPointColor: "#ffffff",
      midPointOpacity: 1,
      midPointOutlineColor: "#4f46e5",
      midPointWidth: 5,
      midPointOutlineWidth: 2,
      midPointOutlineOpacity: 1,
    },
  });

  return {
    modes: [
      selectMode,
      pointMode,
      markerMode,
      lineStringMode,
      polygonMode,
      rectangleMode,
      angledRectangleMode,
      circleMode,
      ellipseMode,
    ],
    lineStringMode,
    polygonMode,
  };
}
