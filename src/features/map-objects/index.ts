export {
  MapObjectsSynchronizer,
  type MapObjectsApi,
  type MapObjectsSynchronizerOptions,
} from "./lib/map-objects-synchronizer";
export { FeatureIdMap } from "./lib/feature-id-map";
export {
  createMapObjectsApi,
  removeMapObjectFromCache,
} from "./lib/map-objects-api";
export { SyncStatus } from "./ui/sync-status";
export { SyncErrorBanner } from "./ui/sync-error-banner";
export {
  getDefaultVisualStyle,
  getVisualFields,
  getWidthFieldLabel,
  isHexColorString,
  readVisualStyle,
  type SimpleGeometryType,
  type VisualProperties,
  type VisualPropertyKey,
} from "./lib/visual-style";
export {
  toSelectedObjectPresentation,
  type SelectedObjectPresentation,
} from "./lib/object-presentation";
export { normalizeGeometryForBackend } from "./lib/geometry-normalization";
export { sanitizeFeatureProperties } from "./lib/feature-property-sanitization";
export {
  toTerraDrawFeature,
  toWriteInput,
} from "./lib/terra-draw-feature-adapter";
export {
  syncReducer,
  setObjectSyncState,
  removeObjectSyncState,
  setSkippedUnsupported,
  resetSyncState,
  selectSyncState,
  selectAggregateSyncStatus,
  selectSyncErrorCount,
  selectSyncErrorMessage,
  selectSkippedUnsupported,
  type ObjectSyncStatus,
  type AggregateSyncStatus,
  type ObjectSyncEntry,
} from "./model/sync-slice";
