import type { AppDispatch } from "../../../app/store/store";
import { mapObjectApi } from "../../../entities/map-object/api/map-object-api";
import type {
  GeoJsonFeature,
  MapObjectWriteInput,
} from "../../../entities/map-object";
import type { MapObjectsApi } from "./map-objects-synchronizer";

function upsertFeatureInCache(
  dispatch: AppDispatch,
  feature: GeoJsonFeature,
): void {
  dispatch(
    mapObjectApi.util.updateQueryData("getMapObjects", undefined, (draft) => {
      const index = draft.findIndex((item) => item.id === feature.id);

      if (index >= 0) {
        draft[index] = feature;
      } else {
        draft.push(feature);
      }
    }),
  );
}

export function removeMapObjectFromCache(
  dispatch: AppDispatch,
  id: string,
): void {
  dispatch(
    mapObjectApi.util.updateQueryData("getMapObjects", undefined, (draft) => {
      const index = draft.findIndex((item) => item.id === id);

      if (index >= 0) {
        draft.splice(index, 1);
      }
    }),
  );
}

export function createMapObjectsApi(dispatch: AppDispatch): MapObjectsApi {
  return {
    createObject: async (input: MapObjectWriteInput) => {
      const feature = await dispatch(
        mapObjectApi.endpoints.createMapObject.initiate(input),
      ).unwrap();
      upsertFeatureInCache(dispatch, feature);
      return feature;
    },
    updateObject: async (id: string, input: MapObjectWriteInput) => {
      const feature = await dispatch(
        mapObjectApi.endpoints.updateMapObject.initiate({ id, ...input }),
      ).unwrap();
      upsertFeatureInCache(dispatch, feature);
      return feature;
    },
    deleteObject: async (id: string) => {
      await dispatch(mapObjectApi.endpoints.deleteMapObject.initiate(id)).unwrap();
      removeMapObjectFromCache(dispatch, id);
    },
  };
}
