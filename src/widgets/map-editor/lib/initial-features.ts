import type { GeoJSONStoreFeatures } from "terra-draw";
import type { GeoJsonFeature } from "../../../entities/map-object";
import { toTerraDrawFeature } from "../../../features/map-objects";

export interface InitialTerraDrawFeatures {
  features: GeoJSONStoreFeatures[];
  unsupportedCount: number;
}

export function toInitialTerraDrawFeatures(
  objects: GeoJsonFeature[],
): InitialTerraDrawFeatures {
  const features: GeoJSONStoreFeatures[] = [];
  let unsupportedCount = 0;

  for (const object of objects) {
    const converted = toTerraDrawFeature(object);

    if (converted) {
      features.push(converted);
    } else {
      unsupportedCount += 1;
    }
  }

  return { features, unsupportedCount };
}
