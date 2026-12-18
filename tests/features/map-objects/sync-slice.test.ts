import { describe, expect, it } from "vitest";
import {
  resetSyncState,
  selectAggregateSyncStatus,
  selectSyncErrorCount,
  selectSyncErrorMessage,
  setObjectSyncState,
  removeObjectSyncState,
  syncReducer,
  type ObjectSyncStatus,
} from "../../../src/features/map-objects";

type SyncState = ReturnType<typeof syncReducer>;

function stateWith(
  entries: Array<{ id: string; status: ObjectSyncStatus }>,
): SyncState {
  return entries.reduce<SyncState>(
    (state, entry) =>
      syncReducer(
        state,
        setObjectSyncState({ localId: entry.id, status: entry.status }),
      ),
    syncReducer(undefined, { type: "@@INIT" }),
  );
}

describe("sync slice", () => {
  it("aggregates statuses with error taking priority", () => {
    expect(
      selectAggregateSyncStatus({ mapObjectsSync: stateWith([]) }),
    ).toBe("saved");

    expect(
      selectAggregateSyncStatus({
        mapObjectsSync: stateWith([
          { id: "a", status: "saved" },
          { id: "b", status: "saving" },
        ]),
      }),
    ).toBe("saving");

    expect(
      selectAggregateSyncStatus({
        mapObjectsSync: stateWith([
          { id: "a", status: "unsaved" },
          { id: "b", status: "error" },
        ]),
      }),
    ).toBe("error");
  });

  it("collects unique error messages and error count for the sync banner", () => {
    let state = syncReducer(undefined, { type: "@@INIT" });
    state = syncReducer(
      state,
      setObjectSyncState({
        localId: "a",
        status: "error",
        errorMessage: "Server unavailable",
      }),
    );
    state = syncReducer(
      state,
      setObjectSyncState({
        localId: "b",
        status: "error",
        errorMessage: "Server unavailable",
      }),
    );
    state = syncReducer(
      state,
      setObjectSyncState({
        localId: "c",
        status: "error",
        errorMessage: "Request is too large",
      }),
    );
    state = syncReducer(
      state,
      setObjectSyncState({ localId: "d", status: "saved" }),
    );

    expect(selectSyncErrorCount({ mapObjectsSync: state })).toBe(3);
    expect(selectSyncErrorMessage({ mapObjectsSync: state })).toBe(
      "Server unavailable · Request is too large",
    );
  });

  it("removes entries and resets state", () => {
    const state = stateWith([{ id: "a", status: "unsaved" }]);
    const afterRemove = syncReducer(state, removeObjectSyncState("a"));
    expect(selectAggregateSyncStatus({ mapObjectsSync: afterRemove })).toBe(
      "saved",
    );

    const reset = syncReducer(state, resetSyncState());
    expect(reset).toEqual({
      objects: {},
      skippedUnsupported: 0,
    });
  });
});
