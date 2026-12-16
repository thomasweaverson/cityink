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
const POINT_OUTLINE_COLOR = "#a855f7";
const POINT_OUTLINE_WIDTH = 2;
const POINT_OUTLINE_GAP = 4;
const POINT_SELECTION_OUTLINE_CLASS = "terra-draw-selected-point-outline";
const MARKER_SELECTION_OUTLINE_CLASS = "terra-draw-selected-marker-outline";
const SELECTED_MARKER_WIDTH = 34;
const SELECTED_MARKER_HEIGHT = 42;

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
  private selectedFeatureId: string | null = null;
  private selectionOutlineElement: HTMLDivElement | null = null;
  private markerDrag: {
    pointerId: number;
    featureId: string;
    startClientX: number;
    startClientY: number;
    startAnchorLngLat: [number, number];
  } | null = null;

  private readonly handleMapRender = (): void => {
    this.updateSelectionOutline();
  };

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
    this.selectedFeatureId = String(id);
    this.updateSelectionOutline();
    this.options.onSelect?.(String(id));
  };

  private readonly handleDeselect = (): void => {
    this.selectedFeatureId = null;
    this.updateSelectionOutline();
    this.options.onSelect?.(null);
  };

  private readonly handleChange = (
    ids: (string | number)[],
    type: string,
    context?: TerraDrawChangeContext,
  ): void => {
    this.updateSelectionOutline();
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
    this.attachSelectionOutline();
    draw.start();
    draw.setMode(initialMode);
  }

  stop(): void {
    this.detachSelectionOutline();
    this.selectedFeatureId = null;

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

  deselectFeature(id: string): void {
    this.draw?.deselectFeature(id);
  }

  updateFeatureProperties(
    id: string,
    properties: Record<string, string | number | boolean | null | undefined>,
  ): void {
    this.draw?.updateFeatureProperties(id, properties);
    this.updateSelectionOutline();
  }

  removeFeatures(ids: string[]): void {
    this.draw?.removeFeatures(ids);

    if (
      this.selectedFeatureId !== null &&
      ids.includes(this.selectedFeatureId)
    ) {
      this.selectedFeatureId = null;
    }

    this.updateSelectionOutline();
  }

  private attachSelectionOutline(): void {
    if (this.selectionOutlineElement) {
      return;
    }

    const element = document.createElement("div");
    element.className = POINT_SELECTION_OUTLINE_CLASS;
    element.setAttribute("aria-hidden", "true");
    Object.assign(element.style, {
      position: "absolute",
      top: "0",
      left: "0",
      display: "none",
      pointerEvents: "none",
      cursor: "grab",
      userSelect: "none",
      touchAction: "none",
      boxSizing: "border-box",
      borderRadius: "50%",
      border: `${POINT_OUTLINE_WIDTH}px dashed ${POINT_OUTLINE_COLOR}`,
      transform: "translate(-50%, -50%)",
      zIndex: "1",
    });
    element.addEventListener("pointerdown", this.handleOutlinePointerDown);

    this.map.getContainer().appendChild(element);
    this.map.on("render", this.handleMapRender);
    this.selectionOutlineElement = element;
  }

  private detachSelectionOutline(): void {
    this.endMarkerDrag();
    this.map.off("render", this.handleMapRender);

    if (this.selectionOutlineElement) {
      this.selectionOutlineElement.removeEventListener(
        "pointerdown",
        this.handleOutlinePointerDown,
      );
      this.selectionOutlineElement.remove();
      this.selectionOutlineElement = null;
    }
  }

  private readonly handleOutlinePointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 || !event.isPrimary) {
      return;
    }

    if (!this.draw || this.draw.getMode() !== "select") {
      return;
    }

    const featureId = this.selectedFeatureId;

    if (!featureId) {
      return;
    }

    const feature = this.draw.getSnapshotFeature(featureId);
    const coordinates = feature?.geometry.type === "Point"
      ? feature.geometry.coordinates
      : null;

    if (
      !feature ||
      feature.properties?.marker !== true ||
      !Array.isArray(coordinates) ||
      typeof coordinates[0] !== "number" ||
      typeof coordinates[1] !== "number"
    ) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    this.markerDrag = {
      pointerId: event.pointerId,
      featureId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startAnchorLngLat: [coordinates[0], coordinates[1]],
    };

    const element = this.selectionOutlineElement;

    if (element) {
      element.style.cursor = "grabbing";

      try {
        element.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture may be unavailable; window listeners still track drag.
      }
    }

    window.addEventListener("pointermove", this.handleOutlinePointerMove, true);
    window.addEventListener("pointerup", this.handleOutlinePointerUp, true);
    window.addEventListener("pointercancel", this.handleOutlinePointerUp, true);
  };

  private readonly handleOutlinePointerMove = (event: PointerEvent): void => {
    const drag = this.markerDrag;

    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    const draw = this.draw;

    if (!draw) {
      return;
    }

    const base = this.map.project(drag.startAnchorLngLat);
    const next = this.map.unproject([
      base.x + (event.clientX - drag.startClientX),
      base.y + (event.clientY - drag.startClientY),
    ]);
    const coordinate = [
      Number(next.lng.toFixed(6)),
      Number(next.lat.toFixed(6)),
    ] as [number, number];

    draw.updateFeatureGeometry(drag.featureId, {
      type: "Point",
      coordinates: coordinate,
    });
    this.options.onChange?.(
      [drag.featureId],
      this.getFeatures(),
      "update",
      undefined,
    );
  };

  private readonly handleOutlinePointerUp = (event: PointerEvent): void => {
    if (!this.markerDrag || event.pointerId !== this.markerDrag.pointerId) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    this.endMarkerDrag();
  };

  private endMarkerDrag(): void {
    const drag = this.markerDrag;

    if (!drag) {
      return;
    }

    this.markerDrag = null;
    window.removeEventListener(
      "pointermove",
      this.handleOutlinePointerMove,
      true,
    );
    window.removeEventListener("pointerup", this.handleOutlinePointerUp, true);
    window.removeEventListener(
      "pointercancel",
      this.handleOutlinePointerUp,
      true,
    );

    const element = this.selectionOutlineElement;

    if (element) {
      element.style.cursor = "grab";

      try {
        if (element.hasPointerCapture(drag.pointerId)) {
          element.releasePointerCapture(drag.pointerId);
        }
      } catch {
        // Pointer capture release is best-effort.
      }
    }
  }

  private updateSelectionOutline(): void {
    const element = this.selectionOutlineElement;

    if (!element) {
      return;
    }

    const selectedId = this.selectedFeatureId;
    const feature =
      selectedId !== null ? this.draw?.getSnapshotFeature(selectedId) : undefined;

    if (
      !feature ||
      isGuidanceFeature(feature) ||
      feature.geometry.type !== "Point"
    ) {
      element.style.display = "none";
      return;
    }

    const coordinates = feature.geometry.coordinates;

    if (
      !Array.isArray(coordinates) ||
      typeof coordinates[0] !== "number" ||
      typeof coordinates[1] !== "number"
    ) {
      element.style.display = "none";
      return;
    }

    const point = this.map.project([coordinates[0], coordinates[1]]);

    if (feature.properties?.marker === true) {
      const outlineOffset = SELECTED_MARKER_HEIGHT / 2;
      const width =
        SELECTED_MARKER_WIDTH +
        2 * (POINT_OUTLINE_WIDTH + POINT_OUTLINE_GAP);
      const height =
        SELECTED_MARKER_HEIGHT +
        2 * (POINT_OUTLINE_WIDTH + POINT_OUTLINE_GAP);

      element.className = MARKER_SELECTION_OUTLINE_CLASS;
      element.style.borderRadius = "0";
      element.style.pointerEvents = "auto";
      element.style.display = "block";
      element.style.left = `${point.x}px`;
      element.style.top = `${point.y - outlineOffset}px`;
      element.style.width = `${width}px`;
      element.style.height = `${height}px`;
      return;
    }

    const pointWidth = readNumber(feature, "width", 5, 2, 40);
    const size =
      2 * (pointWidth + POINT_OUTLINE_WIDTH + POINT_OUTLINE_GAP);

    element.className = POINT_SELECTION_OUTLINE_CLASS;
    element.style.borderRadius = "50%";
    element.style.pointerEvents = "none";
    element.style.display = "block";
    element.style.left = `${point.x}px`;
    element.style.top = `${point.y}px`;
    element.style.width = `${size}px`;
    element.style.height = `${size}px`;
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
}
