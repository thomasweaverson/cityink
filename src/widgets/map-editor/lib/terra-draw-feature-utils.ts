import type { GeoJSONStoreFeatures } from "terra-draw";

export function isGuidanceFeature(feature: GeoJSONStoreFeatures): boolean {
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
