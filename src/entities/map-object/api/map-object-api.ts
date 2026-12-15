import { baseApi } from "../../../shared/api/base-api";
import type {
  GeoJsonFeature,
  MapObjectWriteInput,
} from "../model/types";

export interface UpdateMapObjectRequest extends MapObjectWriteInput {
  id: string;
}

export const mapObjectApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMapObjects: builder.query<GeoJsonFeature[], void>({
      query: () => ({ url: "/api/maps/me/objects", method: "GET" }),
      providesTags: ["MapObject"],
    }),
    createMapObject: builder.mutation<GeoJsonFeature, MapObjectWriteInput>({
      query: (body) => ({ url: "/api/maps/me/objects", method: "POST", body }),
    }),
    updateMapObject: builder.mutation<GeoJsonFeature, UpdateMapObjectRequest>({
      query: ({ id, ...body }) => ({
        url: `/api/maps/me/objects/${id}`,
        method: "PATCH",
        body,
      }),
    }),
    deleteMapObject: builder.mutation<void, string>({
      query: (id) => ({
        url: `/api/maps/me/objects/${id}`,
        method: "DELETE",
      }),
    }),
  }),
});

export const {
  useGetMapObjectsQuery,
  useCreateMapObjectMutation,
  useUpdateMapObjectMutation,
  useDeleteMapObjectMutation,
} = mapObjectApi;
