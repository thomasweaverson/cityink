import type { Map as MapLibreMap } from "maplibre-gl";
import type { TerraDraw } from "terra-draw";
import { isGuidanceFeature } from "./terra-draw-feature-utils";

const OBJECT_HOVER_TOLERANCE_PX = 40;
const OBJECT_HOVER_CURSOR = "pointer";
const SELECT_MODE = "select";

const OBJECT_HIT_OPTIONS = {
  pointerDistance: OBJECT_HOVER_TOLERANCE_PX,
  ignoreSelectFeatures: true,
  ignoreCoordinatePoints: true,
  ignoreClosingPoints: true,
  ignoreSnappingPoints: true,
  ignoreCurrentlyDrawing: true,
} as const;

interface ObjectHoverCursorOptions {
  map: MapLibreMap;
  getDraw: () => TerraDraw | null;
  getSelectedFeatureId: () => string | null;
}

export class ObjectHoverCursor {
  private readonly canvas: HTMLCanvasElement;
  private readonly options: ObjectHoverCursorOptions;

  constructor(options: ObjectHoverCursorOptions) {
    this.options = options;
    this.canvas = options.map.getCanvas();
  }

  attach(): void {
    this.canvas.addEventListener("pointermove", this.handlePointerMove);
    this.canvas.addEventListener("pointerdown", this.handlePointerDown);
    this.canvas.addEventListener("pointerleave", this.handlePointerLeave);
  }

  detach(): void {
    this.canvas.removeEventListener("pointermove", this.handlePointerMove);
    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    this.canvas.removeEventListener("pointerleave", this.handlePointerLeave);
    this.reset();
  }

  reset(): void {
    if (this.canvas.style.cursor === OBJECT_HOVER_CURSOR) {
      this.canvas.style.removeProperty("cursor");
    }
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const draw = this.options.getDraw();

    if (
      !draw ||
      draw.getMode() !== SELECT_MODE ||
      !event.isPrimary ||
      event.buttons !== 0
    ) {
      this.reset();
      return;
    }

    const hoveredFeatures = draw
      .getFeaturesAtPointerEvent(event, OBJECT_HIT_OPTIONS)
      .filter(
        (feature) =>
          !isGuidanceFeature(feature) &&
          feature.properties?.currentlyDrawing !== true,
      );

    if (hoveredFeatures.length === 0) {
      this.reset();
      return;
    }

    const selectedFeatureId = this.options.getSelectedFeatureId();

    if (
      selectedFeatureId !== null &&
      hoveredFeatures.some(
        (feature) =>
          feature.id !== undefined && String(feature.id) === selectedFeatureId,
      )
    ) {
      this.reset();
      return;
    }

    this.canvas.style.cursor = OBJECT_HOVER_CURSOR;
  };

  private readonly handlePointerDown = (): void => {
    this.reset();
  };

  private readonly handlePointerLeave = (): void => {
    this.reset();
  };
}
