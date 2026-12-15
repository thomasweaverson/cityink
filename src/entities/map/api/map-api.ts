import { baseApi } from "../../../shared/api/base-api";
import type { MapDto } from "../model/types";

export interface CreateMapRequest {
  name?: string;
}

export interface UpdateMapNameRequest {
  name: string;
}

export const mapApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyMap: builder.query<MapDto, void>({
      query: () => ({ url: "/api/maps/me", method: "GET" }),
      providesTags: ["Map"],
    }),
    createMap: builder.mutation<MapDto, CreateMapRequest>({
      query: (body) => ({ url: "/api/maps", method: "POST", body }),
      invalidatesTags: ["Map"],
    }),
    updateMapName: builder.mutation<MapDto, UpdateMapNameRequest>({
      query: (body) => ({ url: "/api/maps/me", method: "PATCH", body }),
      invalidatesTags: ["Map"],
    }),
  }),
});

export const { useGetMyMapQuery, useCreateMapMutation, useUpdateMapNameMutation } = mapApi;
