import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type ObjectSyncStatus = "saved" | "saving" | "unsaved" | "error";

export type AggregateSyncStatus = ObjectSyncStatus;

export interface ObjectSyncEntry {
  status: ObjectSyncStatus;
  errorMessage: string | null;
}

interface SyncState {
  objects: Record<string, ObjectSyncEntry>;
  skippedUnsupported: number;
}

const initialState: SyncState = {
  objects: {},
  skippedUnsupported: 0,
};

const syncSlice = createSlice({
  name: "mapObjectsSync",
  initialState,
  reducers: {
    setObjectSyncState(
      state,
      action: PayloadAction<{
        localId: string;
        status: ObjectSyncStatus;
        errorMessage?: string | null;
      }>,
    ) {
      state.objects[action.payload.localId] = {
        status: action.payload.status,
        errorMessage: action.payload.errorMessage ?? null,
      };
    },
    removeObjectSyncState(state, action: PayloadAction<string>) {
      delete state.objects[action.payload];
    },
    setSkippedUnsupported(state, action: PayloadAction<number>) {
      state.skippedUnsupported = action.payload;
    },
    resetSyncState() {
      return initialState;
    },
  },
});

export const {
  setObjectSyncState,
  removeObjectSyncState,
  setSkippedUnsupported,
  resetSyncState,
} = syncSlice.actions;

export const syncReducer = syncSlice.reducer;

interface SyncRootState {
  mapObjectsSync: SyncState;
}

export const selectSyncState = (state: SyncRootState): SyncState =>
  state.mapObjectsSync;

export const selectSkippedUnsupported = (state: SyncRootState): number =>
  state.mapObjectsSync.skippedUnsupported;

export const selectAggregateSyncStatus = (
  state: SyncRootState,
): AggregateSyncStatus => {
  const entries = Object.values(state.mapObjectsSync.objects);

  if (entries.some((entry) => entry.status === "error")) {
    return "error";
  }

  if (entries.some((entry) => entry.status === "saving")) {
    return "saving";
  }

  if (entries.some((entry) => entry.status === "unsaved")) {
    return "unsaved";
  }

  return "saved";
};

export const selectSyncErrorCount = (state: SyncRootState): number =>
  Object.values(state.mapObjectsSync.objects).filter(
    (entry) => entry.status === "error",
  ).length;

export const selectSyncErrorMessage = (
  state: SyncRootState,
): string | null => {
  const messages: string[] = [];

  for (const entry of Object.values(state.mapObjectsSync.objects)) {
    if (entry.status !== "error") {
      continue;
    }

    const message = entry.errorMessage?.trim() || "Changes could not be saved.";

    if (!messages.includes(message)) {
      messages.push(message);
    }
  }

  return messages.length > 0 ? messages.join(" · ") : null;
};
