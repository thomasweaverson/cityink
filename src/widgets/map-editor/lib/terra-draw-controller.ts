import { TerraDrawMapLibreGLAdapter } from "terra-draw-maplibre-gl-adapter";
import type { Map as MapLibreMap } from "maplibre-gl";
import {
  TerraDraw,
  type GeoJSONStoreFeatures,
  type IdStrategy,
} from "terra-draw";
import type { ToolId } from "../../../features/drawing-tools";
import { SelectionOutline } from "./selection-outline";
import { isGuidanceFeature } from "./terra-draw-feature-utils";
import { createTerraDrawModes } from "./terra-draw-modes";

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

export class TerraDrawController {
  private readonly map: MapLibreMap;
  private readonly options: TerraDrawControllerOptions;
  private readonly selectionOutline: SelectionOutline;
  private draw: TerraDraw | null = null;
  private selectedFeatureId: string | null = null;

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
    this.selectionOutline = new SelectionOutline({
      map: this.map,
      getDraw: () => this.draw,
      getSelectedFeatureId: () => this.selectedFeatureId,
      onMarkerDrag: (featureId, coordinate) => {
        this.draw?.updateFeatureGeometry(featureId, {
          type: "Point",
          coordinates: coordinate,
        });
        this.options.onChange?.(
          [featureId],
          this.getFeatures(),
          "update",
          undefined,
        );
      },
    });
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
      modes: createTerraDrawModes(this.options.markerUrl),
      idStrategy,
    });

    this.draw = draw;
    draw.on("finish", this.handleFinish);
    draw.on("select", this.handleSelect);
    draw.on("deselect", this.handleDeselect);
    draw.on("change", this.handleChange);
    this.selectionOutline.attach();
    draw.start();
    draw.setMode(initialMode);
  }

  stop(): void {
    this.selectionOutline.detach();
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

  private updateSelectionOutline(): void {
    this.selectionOutline.update();
  }
}
