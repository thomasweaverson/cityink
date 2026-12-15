import { createAsyncThunk } from "@reduxjs/toolkit";
import type { AppDispatch, RootState } from "../../../app/store/store";
import { mapApi } from "../../../entities/map/api/map-api";
import type { MapDto } from "../../../entities/map";
import { mapObjectApi } from "../../../entities/map-object/api/map-object-api";
import type { GeoJsonFeature } from "../../../entities/map-object";
import type { AuthSession } from "../../../entities/user";
import { isApiError, type ApiError } from "../../../shared/api/api-error";
import { authApi } from "../api/auth-api";

const DEFAULT_MAP_NAME = "My World Map";
const UNAUTHORIZED_ERROR: ApiError = {
  status: 401,
  code: "UNAUTHORIZED",
  message: "Authentication required",
};

export type WorkspaceBootstrapStage = "session" | "map" | "objects";

export interface WorkspaceBootstrapError {
  stage: WorkspaceBootstrapStage;
  error: ApiError;
}

export interface WorkspaceBootstrapResult {
  session: AuthSession;
  map: MapDto;
  objects: GeoJsonFeature[];
}

function toApiError(error: unknown): ApiError {
  if (isApiError(error)) {
    return error;
  }

  return {
    status: 0,
    code: "UNKNOWN_ERROR",
    message: "Unexpected error occurred. Please try again.",
  };
}

function stageForError(error: ApiError): WorkspaceBootstrapStage {
  return error.status === 401 ? "session" : "objects";
}

export const bootstrapWorkspace = createAsyncThunk<
  WorkspaceBootstrapResult,
  void,
  {
    state: RootState;
    dispatch: AppDispatch;
    rejectValue: WorkspaceBootstrapError;
  }
>("workspace/bootstrap", async (_arg, { dispatch, rejectWithValue }) => {
  const sessionResult = await dispatch(
    authApi.endpoints.getSession.initiate(undefined, { forceRefetch: true }),
  );

  if (sessionResult.error) {
    return rejectWithValue({
      stage: "session",
      error: toApiError(sessionResult.error),
    });
  }

  const session = sessionResult.data;

  if (!session) {
    return rejectWithValue({ stage: "session", error: UNAUTHORIZED_ERROR });
  }

  let map: MapDto;
  const mapResult = await dispatch(
    mapApi.endpoints.getMyMap.initiate(undefined, { forceRefetch: true }),
  );

  if (mapResult.error) {
    const mapError = toApiError(mapResult.error);

    if (mapError.status === 401) {
      return rejectWithValue({ stage: "session", error: mapError });
    }

    if (mapError.status === 404 && mapError.code === "MAP_NOT_FOUND") {
      const createResult = await dispatch(
        mapApi.endpoints.createMap.initiate({ name: DEFAULT_MAP_NAME }),
      );

      if (createResult.error) {
        const createError = toApiError(createResult.error);

        if (createError.status === 401) {
          return rejectWithValue({ stage: "session", error: createError });
        }

        if (createError.status === 409 && createError.code === "MAP_ALREADY_EXISTS") {
          const refetchedMap = await dispatch(
            mapApi.endpoints.getMyMap.initiate(undefined, { forceRefetch: true }),
          );

          if (refetchedMap.error) {
            const refetchError = toApiError(refetchedMap.error);
            return rejectWithValue({
              stage: refetchError.status === 401 ? "session" : "map",
              error: refetchError,
            });
          }

          if (!refetchedMap.data) {
            return rejectWithValue({
              stage: "map",
              error: {
                status: 0,
                code: "UNKNOWN_ERROR",
                message: "Map data is missing after reload.",
              },
            });
          }

          map = refetchedMap.data;
        } else {
          return rejectWithValue({ stage: "map", error: createError });
        }
      } else {
        if (!createResult.data) {
          return rejectWithValue({
            stage: "map",
            error: {
              status: 0,
              code: "UNKNOWN_ERROR",
              message: "Map data is missing after creation.",
            },
          });
        }

        map = createResult.data;
        await dispatch(mapApi.util.upsertQueryData("getMyMap", undefined, map));
      }
    } else {
      return rejectWithValue({ stage: "map", error: mapError });
    }
  } else {
    if (!mapResult.data) {
      return rejectWithValue({
        stage: "map",
        error: {
          status: 0,
          code: "UNKNOWN_ERROR",
          message: "Map data is missing.",
        },
      });
    }

    map = mapResult.data;
  }

  const objectsResult = await dispatch(
    mapObjectApi.endpoints.getMapObjects.initiate(undefined, { forceRefetch: true }),
  );

  if (objectsResult.error) {
    const error = toApiError(objectsResult.error);
    return rejectWithValue({ stage: stageForError(error), error });
  }

  return {
    session,
    map,
    objects: objectsResult.data ?? [],
  };
});
