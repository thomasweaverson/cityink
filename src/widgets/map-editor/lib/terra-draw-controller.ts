import {
  TerraDraw,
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
  type IdStrategy,
} from "terra-draw";
import { TerraDrawMapLibreGLAdapter } from "terra-draw-maplibre-gl-adapter";
import type { Map as MapLibreMap } from "maplibre-gl";
import type { ToolId } from "../../../features/drawing-tools";

export type DefaultFeatureProperties = Record<string, string | number | boolean | null>;

export type TerraDrawChangeContext =
  | { origin: "api"; target?: "geometry" | "properties" }
  | { target?: "geometry" | "properties" };

export interface TerraDrawControllerOptions {
  map: MapLibreMap;
  markerUrl: string;
  getDefaultProperties: (mode: string) => DefaultFeatureProperties;
  onSelect?: (id: string | null) => void;
  onFinish?: (
    id: string,
    feature: GeoJSONStoreFeatures,
    context: { mode: string; action: string },
  ) => void;
  onChange?: (
    changedIds: string[],
    features: GeoJSONStoreFeatures[],
    type: string,
    context?: TerraDrawChangeContext,
  ) => void;
}

const DEFAULT_COLOR: HexColor = "#4f46e5";
const DEFAULT_FILL_COLOR: HexColor = "#6366f1";
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

function isHexColor(value: unknown): value is HexColor {
  return typeof value === "string" && HEX_COLOR_PATTERN.test(value);
}

function readHexColor(
  feature: GeoJSONStoreFeatures,
  key: string,
  fallback: HexColor,
): HexColor {
  const value: unknown = feature.properties?.[key];
  return isHexColor(value) ? value : fallback;
}

function readNumber(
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

function isGuidanceFeature(feature: GeoJSONStoreFeatures): boolean {
  const properties = feature.properties;

  if (!properties) {
    return true;
  }

  return Boolean(
    properties.midPoint ||
      properties.selectionPoint ||
      properties.closingPoint ||
      properties.snappingPoint ||
      properties.coordinatePoint ||
      properties.selectionPointFeatureId !== undefined ||
      properties.coordinatePointFeatureId !== undefined ||
      properties.coordinatePointIds !== undefined,
  );
}

export class TerraDrawController {
  private readonly map: MapLibreMap;
  private readonly options: TerraDrawControllerOptions;
  private draw: TerraDraw | null = null;

  private readonly handleFinish = (
    id: string | number,
    context: { mode: string; action: string },
  ): void => {
    if (!this.draw) {
      return;
    }

    let feature = this.draw.getSnapshotFeature(id);

    if (!feature) {
      return;
    }

    if (context.action === "draw") {
      const featureMode = feature.properties?.mode;
      const mode = typeof featureMode === "string" ? featureMode : context.mode;
      const defaults = this.options.getDefaultProperties(mode);

      if (Object.keys(defaults).length > 0) {
        this.draw.updateFeatureProperties(id, defaults);
        feature = this.draw.getSnapshotFeature(id) ?? feature;
      }
    }

    this.options.onFinish?.(String(id), feature, context);
  };

  private readonly handleSelect = (id: string | number): void => {
    this.options.onSelect?.(String(id));
  };

  private readonly handleDeselect = (): void => {
    this.options.onSelect?.(null);
  };

  private readonly handleChange = (
    ids: (string | number)[],
    type: string,
    context?: TerraDrawChangeContext,
  ): void => {
    this.options.onChange?.(
      ids.map((id) => String(id)),
      this.getFeatures(),
      type,
      context,
    );
  };

  constructor(options: TerraDrawControllerOptions) {
    this.map = options.map;
    this.options = options;
  }

  start(initialMode: ToolId): void {
    if (this.draw) {
      return;
    }

    const adapter = new TerraDrawMapLibreGLAdapter({
      map: this.map,
      coordinatePrecision: 6,
    });

    const idStrategy: IdStrategy<string | number> = {
      isValidId: (id) => typeof id === "string" && id.length > 0,
      getId: () => crypto.randomUUID(),
    };

    const draw = new TerraDraw({
      adapter,
      modes: this.createModes(),
      idStrategy,
    });

    this.draw = draw;
    draw.on("finish", this.handleFinish);
    draw.on("select", this.handleSelect);
    draw.on("deselect", this.handleDeselect);
    draw.on("change", this.handleChange);
    draw.start();
    draw.setMode(initialMode);
  }

  stop(): void {
    if (!this.draw) {
      return;
    }

    const draw = this.draw;
    this.draw = null;
    draw.off("finish", this.handleFinish);
    draw.off("select", this.handleSelect);
    draw.off("deselect", this.handleDeselect);
    draw.off("change", this.handleChange);
    draw.stop();
  }

  setMode(mode: ToolId): void {
    if (!this.draw || !this.draw.enabled) {
      return;
    }

    if (this.draw.getMode() !== mode) {
      this.draw.setMode(mode);
    }
  }

  getMode(): string | null {
    return this.draw?.getMode() ?? null;
  }

  getFeatures(): GeoJSONStoreFeatures[] {
    if (!this.draw) {
      return [];
    }

    return this.draw
      .getSnapshot()
      .filter(
        (feature) =>
          !isGuidanceFeature(feature) &&
          feature.properties?.currentlyDrawing !== true,
      );
  }

  getFeature(id: string): GeoJSONStoreFeatures | undefined {
    return this.draw?.getSnapshotFeature(id);
  }

  addFeatures(features: GeoJSONStoreFeatures[]): {
    addedIds: string[];
    rejectedIds: string[];
  } {
    if (!this.draw || features.length === 0) {
      return {
        addedIds: [],
        rejectedIds: features
          .map((feature) => feature.id)
          .filter((id): id is string | number => id !== undefined)
          .map((id) => String(id)),
      };
    }

    const results = this.draw.addFeatures(features);
    const addedIds: string[] = [];
    const rejectedIds: string[] = [];

    results.forEach((result, index) => {
      const feature = features[index];
      const id = feature?.id;

      if (id === undefined) {
        return;
      }

      if (result.valid) {
        addedIds.push(String(id));
      } else {
        rejectedIds.push(String(id));
      }
    });

    return { addedIds, rejectedIds };
  }

  updateFeatureProperties(
    id: string,
    properties: Record<string, string | number | boolean | null | undefined>,
  ): void {
    this.draw?.updateFeatureProperties(id, properties);
  }

  removeFeatures(ids: string[]): void {
    this.draw?.removeFeatures(ids);
  }

  private createModes() {
    const { markerUrl } = this.options;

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

    const pointMode = new TerraDrawPointMode({
      styles: {
        pointColor: readColor,
        pointOpacity: readOpacity,
        pointWidth: (feature) => readNumber(feature, "width", 5, 2, 40),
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
        selectedPointColor: "#4f46e5",
        selectedPointWidth: 7,
        selectedPointOpacity: 1,
        selectedPointOutlineColor: "#ffffff",
        selectedPointOutlineWidth: 2,
        selectedPointOutlineOpacity: 1,
        selectedMarkerUrl: markerUrl,
        selectedMarkerWidth: 34,
        selectedMarkerHeight: 42,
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
}
