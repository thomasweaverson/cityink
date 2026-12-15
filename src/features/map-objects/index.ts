export {
  MapObjectsSynchronizer,
  type MapObjectsApi,
  type MapObjectsSynchronizerOptions,
} from "./lib/map-objects-synchronizer";
export { FeatureIdMap } from "./lib/feature-id-map";
export { createMapObjectsApi } from "./lib/map-objects-api";
export { SyncStatus } from "./ui/sync-status";
export {
  getDefaultVisualStyle,
  getVisualFields,
  isHexColorString,
  readVisualStyle,
  type VisualProperties,
  type VisualPropertyKey,
} from "./lib/visual-style";
export {
  toSelectedObjectPresentation,
  type SelectedObjectPresentation,
} from "./lib/object-presentation";
export {
  normalizeGeometryForBackend,
  sanitizeFeatureProperties,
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
  selectSkippedUnsupported,
  type ObjectSyncStatus,
  type AggregateSyncStatus,
  type ObjectSyncEntry,
} from "./model/sync-slice";
