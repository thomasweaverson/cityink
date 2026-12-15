import { describe, expect, it } from "vitest";
import {
  resetSyncState,
  selectAggregateSyncStatus,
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
