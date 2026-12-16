import type { ApiError } from "../../../shared/api/api-error";
import type { ObjectSyncStatus } from "../model/sync-slice";

export interface ObjectRecord {
  localId: string;
  serverId: string | null;
  kind: "existing" | "new";
  status: ObjectSyncStatus;
  version: number;
  lastSyncedSerialized: string | null;
  timer: number | undefined;
  createInFlight: boolean;
  patchInFlight: boolean;
  deleteInFlight: boolean;
  pendingPatch: boolean;
  deleteRequested: boolean;
  error: ApiError | null;
}

interface ObjectRecordState {
  localId: string;
  serverId: string | null;
  kind: "existing" | "new";
  status: ObjectSyncStatus;
  version: number;
  lastSyncedSerialized: string | null;
}

export function createObjectRecord(state: ObjectRecordState): ObjectRecord {
  return {
    ...state,
    timer: undefined,
    createInFlight: false,
    patchInFlight: false,
    deleteInFlight: false,
    pendingPatch: false,
    deleteRequested: false,
    error: null,
  };
}
