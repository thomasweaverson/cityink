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
  isMarkerIconId,
  readMarkerIconId,
} from "../../../features/marker-icons";
import {
  DEFAULT_COLOR,
  DEFAULT_FILL_COLOR,
  isHexColor,
  SELECTED_MARKER_HEIGHT,
  SELECTED_MARKER_WIDTH,
} from "./terra-draw-style";

export const DRAWING_FINISH_KEY = "Enter";

type DefaultPropertiesResolver = (
  mode: string,
) => Record<string, string | number | boolean | null>;

const EMPTY_DEFAULTS: Record<string, string | number | boolean | null> = {};

export function createTerraDrawModes(
  getDefaultProperties: DefaultPropertiesResolver = () => EMPTY_DEFAULTS,
) {
  const readModeDefault = (
    feature: GeoJSONStoreFeatures,
    key: string,
  ): string | number | boolean | null | undefined => {
    const mode = feature.properties?.mode;

    return typeof mode === "string"
      ? getDefaultProperties(mode)[key]
      : undefined;
  };

  const readColorStyle = (
    feature: GeoJSONStoreFeatures,
    key: string,
    fallback: HexColor,
  ): HexColor => {
    const ownValue = feature.properties?.[key];

    if (isHexColor(ownValue)) {
      return ownValue;
    }

    const defaultValue = readModeDefault(feature, key);

    return isHexColor(defaultValue) ? defaultValue : fallback;
  };

  const readNumberStyle = (
    feature: GeoJSONStoreFeatures,
    key: string,
    fallback: number,
    min: number,
    max: number,
  ): number => {
    const ownValue = feature.properties?.[key];

    if (typeof ownValue === "number" && Number.isFinite(ownValue)) {
      return Math.min(max, Math.max(min, ownValue));
    }

    const defaultValue = readModeDefault(feature, key);

    if (typeof defaultValue === "number" && Number.isFinite(defaultValue)) {
      return Math.min(max, Math.max(min, defaultValue));
    }

    return fallback;
  };

  const readMarkerUrl = (feature: GeoJSONStoreFeatures): string => {
    const ownIcon = feature.properties?.markerIcon;
    const icon = isMarkerIconId(ownIcon)
      ? ownIcon
      : readMarkerIconId(readModeDefault(feature, "markerIcon"));

    return getMarkerIconUrl(icon);
  };
  const readColor = (feature: GeoJSONStoreFeatures): HexColor =>
    readColorStyle(feature, "color", DEFAULT_COLOR);
  const readFillColor = (feature: GeoJSONStoreFeatures): HexColor =>
    readColorStyle(feature, "fillColor", DEFAULT_FILL_COLOR);
  const readOpacity = (feature: GeoJSONStoreFeatures): number =>
    readNumberStyle(feature, "opacity", 1, 0, 1);
  const readWidth = (feature: GeoJSONStoreFeatures): number =>
    readNumberStyle(feature, "width", 3, 1, 28);
  const readFillOpacity = (feature: GeoJSONStoreFeatures): number =>
    readNumberStyle(feature, "fillOpacity", 0.2, 0, 1);
  const readPointWidth = (feature: GeoJSONStoreFeatures): number =>
    readNumberStyle(feature, "width", 5, 2, 40);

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
    cursors: {
      pointerOverFeature: "move",
      pointerOverCoordinate: "move",
      dragStart: "grabbing",
      dragEnd: "move",
      insertMidpoint: "copy",
    },
    flags: {
      point: { feature: { draggable: true } },
      marker: { feature: { draggable: true } },
      linestring: {
        feature: {
          draggable: true,
          selfIntersectable: true,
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
