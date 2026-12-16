import {
  TerraDrawAngledRectangleMode,
  TerraDrawCircleMode,
  TerraDrawEllipseMode,
  TerraDrawLineStringMode,
  TerraDrawMarkerMode,
  TerraDrawPointMode,
  TerraDrawPolygonMode,
  TerraDrawPolyLineMode,
  TerraDrawRectangleMode,
  TerraDrawSelectMode,
  type GeoJSONStoreFeatures,
  type HexColor,
} from "terra-draw";
import {
  DEFAULT_COLOR,
  DEFAULT_FILL_COLOR,
  readHexColor,
  readNumber,
  SELECTED_MARKER_HEIGHT,
  SELECTED_MARKER_WIDTH,
} from "./terra-draw-style";

export function createTerraDrawModes(markerUrl: string) {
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
      markerUrl,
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

  const lineStringMode = new TerraDrawLineStringMode({ styles: lineStyles });

  const polylineMode = new TerraDrawPolyLineMode({
    styles: {
      lineStringColor: readColor,
      lineStringOpacity: readOpacity,
      lineStringWidth: readWidth,
      polygonFillColor: readFillColor,
      polygonFillOpacity: readFillOpacity,
      polygonOutlineColor: readColor,
      polygonOutlineOpacity: readOpacity,
      polygonOutlineWidth: readWidth,
    },
  });

  const polygonMode = new TerraDrawPolygonMode({ styles: polygonStyles });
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
          coordinates: { draggable: true, midpoints: true },
        },
      },
      polyline: {
        feature: {
          draggable: true,
          coordinates: { draggable: true, midpoints: true },
        },
      },
      polygon: {
        feature: {
          draggable: true,
          coordinates: { draggable: true, midpoints: true },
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
      selectedMarkerUrl: markerUrl,
      selectedMarkerWidth: SELECTED_MARKER_WIDTH,
      selectedMarkerHeight: SELECTED_MARKER_HEIGHT,
      selectedMarkerAnchor: "bottom",
      selectedLineStringColor: "#4f46e5",
      selectedLineStringWidth: 4,
      selectedLineStringOpacity: 1,
      selectedPolygonColor: "#6366f1",
      selectedPolygonFillOpacity: 0.25,
      selectedPolygonOutlineColor: "#4f46e5",
      selectedPolygonOutlineWidth: 3,
      selectedPolygonOutlineOpacity: 1,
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

  return [
    selectMode,
    pointMode,
    markerMode,
    lineStringMode,
    polylineMode,
    polygonMode,
    rectangleMode,
    angledRectangleMode,
    circleMode,
    ellipseMode,
  ];
}
