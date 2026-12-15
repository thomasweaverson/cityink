import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import type {
  GeoJsonFeature,
  MapObjectWriteInput,
} from "../../../src/entities/map-object";
import {
  MapObjectsSynchronizer,
  type MapObjectsApi,
  type ObjectSyncStatus,
} from "../../../src/features/map-objects";
import type { ApiError } from "../../../src/shared/api/api-error";

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
}

function createDeferred<T>(): Deferred<T> {
  let resolve: (value: T) => void = () => {};
  let reject: (reason?: unknown) => void = () => {};
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function apiError(status: number, code: string, message: string): ApiError {
  return { status, code, message };
}

function serverFeature(id: string, input: MapObjectWriteInput): GeoJsonFeature {
  return {
    type: "Feature",
    id,
    geometry: input.geometry,
    properties: input.properties,
  };
}

function makePayload(coordinate: number): MapObjectWriteInput {
  return {
    geometry: { type: "Point", coordinates: [coordinate, 52.52] },
    properties: { mode: "point", color: "#4f46e5", width: 5, opacity: 1 },
  };
}

async function settle(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

interface MockApi {
  createObject: Mock<(input: MapObjectWriteInput) => Promise<GeoJsonFeature>>;
  updateObject: Mock<(id: string, input: MapObjectWriteInput) => Promise<GeoJsonFeature>>;
  deleteObject: Mock<(id: string) => Promise<void>>;
}

describe("MapObjectsSynchronizer", () => {
  let payloads: Map<string, MapObjectWriteInput>;
  let api: MockApi;
  let statusChanges: Array<{
    localId: string;
    status: ObjectSyncStatus;
    error: ApiError | null;
  }>;
  let removed: Array<{ localId: string; serverId: string | null }>;
  let unauthorized: Mock<() => void>;
  let synchronizer: MapObjectsSynchronizer;

  beforeEach(() => {
    vi.useFakeTimers();
    payloads = new Map();
    api = {
      createObject: vi.fn(async (input: MapObjectWriteInput) => serverFeature("server-created", input)),
      updateObject: vi.fn(async (id: string, input: MapObjectWriteInput) => serverFeature(id, input)),
      deleteObject: vi.fn(async () => undefined),
    };
    statusChanges = [];
    removed = [];
    unauthorized = vi.fn();

    synchronizer = new MapObjectsSynchronizer({
      api: api as MapObjectsApi,
      getPayload: (localId) => payloads.get(localId) ?? null,
      debounceMs: 1000,
      onStatusChange: (localId, status, error) => {
        statusChanges.push({ localId, status, error });
      },
      onObjectRemoved: (localId, serverId) => {
        removed.push({ localId, serverId });
      },
      onUnauthorized: () => unauthorized(),
    });
  });

  afterEach(() => {
    synchronizer.dispose();
    vi.useRealTimers();
  });

  it("ignores unchanged payloads such as selection changes", async () => {
    payloads.set("obj-1", makePayload(10));
    synchronizer.registerExisting(["obj-1"]);

    synchronizer.markDirty("obj-1");
    await vi.advanceTimersByTimeAsync(2000);

    expect(api.updateObject).not.toHaveBeenCalled();
    expect(statusChanges).toHaveLength(0);
  });

  it("debounces updates by 1000ms and sends the latest payload", async () => {
    payloads.set("obj-1", makePayload(10));
    synchronizer.registerExisting(["obj-1"]);

    payloads.set("obj-1", makePayload(11));
    synchronizer.markDirty("obj-1");
    await vi.advanceTimersByTimeAsync(600);

    payloads.set("obj-1", makePayload(12));
    synchronizer.markDirty("obj-1");
    await vi.advanceTimersByTimeAsync(999);

    expect(api.updateObject).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    await settle();

    expect(api.updateObject).toHaveBeenCalledTimes(1);
    expect(api.updateObject).toHaveBeenCalledWith("obj-1", makePayload(12));
    expect(statusChanges.map((change) => change.status)).toContain("unsaved");
    expect(statusChanges.at(-1)?.status).toBe("saved");
  });

  it("serializes PATCH requests per object and sends changes made during a request afterwards", async () => {
    payloads.set("obj-1", makePayload(10));
    synchronizer.registerExisting(["obj-1"]);

    const first = createDeferred<GeoJsonFeature>();
    const second = createDeferred<GeoJsonFeature>();
    api.updateObject
      .mockImplementationOnce(() => first.promise)
      .mockImplementationOnce(() => second.promise);

    payloads.set("obj-1", makePayload(11));
    synchronizer.markDirty("obj-1");
    await vi.advanceTimersByTimeAsync(1000);

    expect(api.updateObject).toHaveBeenCalledTimes(1);
    expect(api.updateObject).toHaveBeenNthCalledWith(1, "obj-1", makePayload(11));

    payloads.set("obj-1", makePayload(12));
    synchronizer.markDirty("obj-1");
    await vi.advanceTimersByTimeAsync(1500);

    expect(api.updateObject).toHaveBeenCalledTimes(1);

    first.resolve(serverFeature("obj-1", makePayload(11)));
    await settle();

    expect(api.updateObject).toHaveBeenCalledTimes(2);
    expect(api.updateObject).toHaveBeenNthCalledWith(2, "obj-1", makePayload(12));

    second.resolve(serverFeature("obj-1", makePayload(12)));
    await settle();

    expect(statusChanges.at(-1)?.status).toBe("saved");
  });

  it("creates an object once, stores the server id and uses it for updates", async () => {
    payloads.set("local-1", makePayload(10));

    synchronizer.createFromDraw("local-1");
    synchronizer.createFromDraw("local-1");
    await settle();

    expect(api.createObject).toHaveBeenCalledTimes(1);
    expect(synchronizer.getServerId("local-1")).toBe("server-created");
    expect(statusChanges.at(-1)?.status).toBe("saved");

    payloads.set("local-1", makePayload(11));
    synchronizer.markDirty("local-1");
    await vi.advanceTimersByTimeAsync(1000);
    await settle();

    expect(api.updateObject).toHaveBeenCalledWith("server-created", makePayload(11));
  });

  it("keeps a failed creation for retry without duplicate POSTs from repeated events", async () => {
    payloads.set("local-1", makePayload(10));
    api.createObject.mockRejectedValueOnce(apiError(500, "INTERNAL_ERROR", "Server error"));

    synchronizer.createFromDraw("local-1");
    await settle();

    expect(api.createObject).toHaveBeenCalledTimes(1);
    expect(statusChanges.at(-1)?.status).toBe("error");
    expect(statusChanges.at(-1)?.error?.status).toBe(500);

    synchronizer.retry();
    await settle();

    expect(api.createObject).toHaveBeenCalledTimes(2);
    expect(statusChanges.at(-1)?.status).toBe("saved");
  });

  it("saves edits made while creation is still in flight", async () => {
    payloads.set("local-1", makePayload(10));
    const pendingCreate = createDeferred<GeoJsonFeature>();
    api.createObject.mockImplementationOnce(() => pendingCreate.promise);

    synchronizer.createFromDraw("local-1");
    await settle();

    payloads.set("local-1", makePayload(11));
    synchronizer.markDirty("local-1");
    await settle();

    pendingCreate.resolve(serverFeature("server-1", makePayload(10)));
    await settle();
    await vi.advanceTimersByTimeAsync(1000);
    await settle();

    expect(api.updateObject).toHaveBeenCalledWith("server-1", makePayload(11));
    expect(statusChanges.at(-1)?.status).toBe("saved");
  });

  it("cancels pending debounce and sends DELETE instead of a stale PATCH", async () => {
    payloads.set("obj-1", makePayload(10));
    synchronizer.registerExisting(["obj-1"]);

    payloads.set("obj-1", makePayload(11));
    synchronizer.markDirty("obj-1");
    await vi.advanceTimersByTimeAsync(500);

    synchronizer.deleteObject("obj-1");
    await settle();
    await vi.advanceTimersByTimeAsync(2000);

    expect(api.updateObject).not.toHaveBeenCalled();
    expect(api.deleteObject).toHaveBeenCalledWith("obj-1");
    expect(removed).toEqual([{ localId: "obj-1", serverId: "obj-1" }]);
  });

  it("keeps an object after a failed DELETE and allows retrying it", async () => {
    payloads.set("obj-1", makePayload(10));
    synchronizer.registerExisting(["obj-1"]);

    api.deleteObject.mockRejectedValueOnce(apiError(500, "INTERNAL_ERROR", "Server error"));

    synchronizer.deleteObject("obj-1");
    await settle();

    expect(removed).toHaveLength(0);
    expect(statusChanges.at(-1)?.status).toBe("error");

    synchronizer.retry();
    await settle();

    expect(api.deleteObject).toHaveBeenCalledTimes(2);
    expect(removed).toEqual([{ localId: "obj-1", serverId: "obj-1" }]);
  });

  it("deletes a newly created object after its POST resolves", async () => {
    payloads.set("local-1", makePayload(10));
    const pendingCreate = createDeferred<GeoJsonFeature>();
    const deleteDeferred = createDeferred<void>();
    api.createObject.mockImplementationOnce(() => pendingCreate.promise);
    api.deleteObject.mockImplementationOnce(() => deleteDeferred.promise);

    synchronizer.createFromDraw("local-1");
    await settle();

    synchronizer.deleteObject("local-1");
    await settle();

    expect(api.deleteObject).not.toHaveBeenCalled();

    pendingCreate.resolve(serverFeature("server-1", makePayload(10)));
    await settle();

    expect(api.deleteObject).toHaveBeenCalledWith("server-1");

    deleteDeferred.resolve();
    await settle();

    expect(removed).toEqual([{ localId: "local-1", serverId: "server-1" }]);
  });

  it("removes an unsaved failed creation locally on delete without calling DELETE", async () => {
    payloads.set("local-1", makePayload(10));
    api.createObject.mockRejectedValueOnce(apiError(500, "INTERNAL_ERROR", "Server error"));

    synchronizer.createFromDraw("local-1");
    await settle();

    synchronizer.deleteObject("local-1");
    await settle();

    expect(api.deleteObject).not.toHaveBeenCalled();
    expect(removed).toEqual([{ localId: "local-1", serverId: null }]);
  });

  it("treats 404 OBJECT_NOT_FOUND on update as a removed object", async () => {
    payloads.set("obj-1", makePayload(10));
    synchronizer.registerExisting(["obj-1"]);
    api.updateObject.mockRejectedValueOnce(
      apiError(404, "OBJECT_NOT_FOUND", "Object not found"),
    );

    payloads.set("obj-1", makePayload(11));
    synchronizer.markDirty("obj-1");
    await vi.advanceTimersByTimeAsync(1000);
    await settle();

    expect(removed).toEqual([{ localId: "obj-1", serverId: "obj-1" }]);
    expect(statusChanges.at(-1)?.status).not.toBe("saved");
  });

  it("treats 404 OBJECT_NOT_FOUND on delete as already deleted", async () => {
    payloads.set("obj-1", makePayload(10));
    synchronizer.registerExisting(["obj-1"]);
    api.deleteObject.mockRejectedValueOnce(
      apiError(404, "OBJECT_NOT_FOUND", "Object not found"),
    );

    synchronizer.deleteObject("obj-1");
    await settle();

    expect(removed).toEqual([{ localId: "obj-1", serverId: "obj-1" }]);
  });

  it("calls onUnauthorized on 401 and does not loop retries automatically", async () => {
    payloads.set("obj-1", makePayload(10));
    synchronizer.registerExisting(["obj-1"]);
    api.updateObject.mockRejectedValue(
      apiError(401, "UNAUTHORIZED", "Authentication required"),
    );

    payloads.set("obj-1", makePayload(11));
    synchronizer.markDirty("obj-1");
    await vi.advanceTimersByTimeAsync(1000);
    await settle();
    await vi.advanceTimersByTimeAsync(5000);
    await settle();

    expect(unauthorized).toHaveBeenCalledTimes(1);
    expect(api.updateObject).toHaveBeenCalledTimes(1);
    expect(statusChanges.at(-1)?.status).toBe("error");
  });

  it("keeps local changes after a failed update and retries with the latest payload", async () => {
    payloads.set("obj-1", makePayload(10));
    synchronizer.registerExisting(["obj-1"]);
    api.updateObject.mockRejectedValueOnce(apiError(500, "INTERNAL_ERROR", "Server error"));

    payloads.set("obj-1", makePayload(11));
    synchronizer.markDirty("obj-1");
    await vi.advanceTimersByTimeAsync(1000);
    await settle();

    expect(statusChanges.at(-1)?.status).toBe("error");

    payloads.set("obj-1", makePayload(12));
    synchronizer.markDirty("obj-1");
    await vi.advanceTimersByTimeAsync(2000);
    await settle();

    expect(api.updateObject).toHaveBeenCalledTimes(1);

    synchronizer.retry();
    await settle();

    expect(api.updateObject).toHaveBeenCalledTimes(2);
    expect(api.updateObject).toHaveBeenLastCalledWith("obj-1", makePayload(12));
    expect(statusChanges.at(-1)?.status).toBe("saved");
  });
});
