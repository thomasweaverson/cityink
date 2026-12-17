import type { Map as MapLibreMap } from "maplibre-gl";
import type { TerraDraw } from "terra-draw";
import { isGuidanceFeature } from "./terra-draw-feature-utils";
import {
  readNumber,
  SELECTED_MARKER_HEIGHT,
  SELECTED_MARKER_WIDTH,
} from "./terra-draw-style";

const POINT_OUTLINE_COLOR = "#a855f7";
const POINT_OUTLINE_WIDTH = 2;
const POINT_OUTLINE_GAP = 4;
const POINT_SELECTION_OUTLINE_CLASS = "terra-draw-selected-point-outline";
const MARKER_SELECTION_OUTLINE_CLASS = "terra-draw-selected-marker-outline";

interface MarkerDragState {
  pointerId: number;
  featureId: string;
  startClientX: number;
  startClientY: number;
  startAnchorLngLat: [number, number];
}

interface SelectionOutlineOptions {
  map: MapLibreMap;
  getDraw: () => TerraDraw | null;
  getSelectedFeatureId: () => string | null;
  onMarkerDrag: (featureId: string, coordinate: [number, number]) => void;
}

export class SelectionOutline {
  private readonly map: MapLibreMap;
  private readonly options: SelectionOutlineOptions;
  private element: HTMLDivElement | null = null;
  private markerDrag: MarkerDragState | null = null;

  constructor(options: SelectionOutlineOptions) {
    this.map = options.map;
    this.options = options;
  }

  attach(): void {
    if (this.element) {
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
      cursor: "move",
      userSelect: "none",
      touchAction: "none",
      boxSizing: "border-box",
      borderRadius: "50%",
      border: `${POINT_OUTLINE_WIDTH}px dashed ${POINT_OUTLINE_COLOR}`,
      transform: "translate(-50%, -50%)",
      zIndex: "1",
    });
    element.addEventListener("pointerdown", this.handlePointerDown);

    this.element = element;
    this.map.getContainer().appendChild(element);
    this.map.on("render", this.handleMapRender);
  }

  detach(): void {
    this.endMarkerDrag();
    this.map.off("render", this.handleMapRender);

    if (this.element) {
      this.element.removeEventListener("pointerdown", this.handlePointerDown);
      this.element.remove();
      this.element = null;
    }
  }

  update(): void {
    const element = this.element;

    if (!element) {
      return;
    }

    const selectedId = this.options.getSelectedFeatureId();
    const draw = this.options.getDraw();
    const feature =
      selectedId !== null ? draw?.getSnapshotFeature(selectedId) : undefined;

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
    const size = 2 * (pointWidth + POINT_OUTLINE_WIDTH + POINT_OUTLINE_GAP);

    element.className = POINT_SELECTION_OUTLINE_CLASS;
    element.style.borderRadius = "50%";
    element.style.pointerEvents = "none";
    element.style.display = "block";
    element.style.left = `${point.x}px`;
    element.style.top = `${point.y}px`;
    element.style.width = `${size}px`;
    element.style.height = `${size}px`;
  }

  private readonly handleMapRender = (): void => {
    this.update();
  };

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 || !event.isPrimary) {
      return;
    }

    const draw = this.options.getDraw();

    if (!draw || draw.getMode() !== "select") {
      return;
    }

    const featureId = this.options.getSelectedFeatureId();

    if (!featureId) {
      return;
    }

    const feature = draw.getSnapshotFeature(featureId);
    const coordinates =
      feature?.geometry.type === "Point" ? feature.geometry.coordinates : null;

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

    const element = this.element;

    if (element) {
      element.style.cursor = "grabbing";

      try {
        element.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture may be unavailable; window listeners still track drag.
      }
    }

    window.addEventListener("pointermove", this.handlePointerMove, true);
    window.addEventListener("pointerup", this.handlePointerUp, true);
    window.addEventListener("pointercancel", this.handlePointerUp, true);
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const drag = this.markerDrag;

    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (!this.options.getDraw()) {
      return;
    }

    const base = this.map.project(drag.startAnchorLngLat);
    const next = this.map.unproject([
      base.x + (event.clientX - drag.startClientX),
      base.y + (event.clientY - drag.startClientY),
    ]);
    const coordinate: [number, number] = [
      Number(next.lng.toFixed(6)),
      Number(next.lat.toFixed(6)),
    ];

    this.options.onMarkerDrag(drag.featureId, coordinate);
  };

  private readonly handlePointerUp = (event: PointerEvent): void => {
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
    window.removeEventListener("pointermove", this.handlePointerMove, true);
    window.removeEventListener("pointerup", this.handlePointerUp, true);
    window.removeEventListener("pointercancel", this.handlePointerUp, true);

    const element = this.element;

    if (element) {
      element.style.cursor = "move";

      try {
        if (element.hasPointerCapture(drag.pointerId)) {
          element.releasePointerCapture(drag.pointerId);
        }
      } catch {
        // Pointer capture release is best-effort.
      }
    }
  }
}
