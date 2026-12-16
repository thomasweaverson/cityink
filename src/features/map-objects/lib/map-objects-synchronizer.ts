import type {
  GeoJsonFeature,
  MapObjectWriteInput,
} from "../../../entities/map-object";
import { isApiError, toApiError, type ApiError } from "../../../shared/api/api-error";
import type { ObjectSyncStatus } from "../model/sync-slice";
import { canonicalJson } from "./canonical-json";
import { FeatureIdMap } from "./feature-id-map";
import { createObjectRecord, type ObjectRecord } from "./object-record";

export interface MapObjectsApi {
  createObject(input: MapObjectWriteInput): Promise<GeoJsonFeature>;
  updateObject(id: string, input: MapObjectWriteInput): Promise<GeoJsonFeature>;
  deleteObject(id: string): Promise<void>;
}

export interface MapObjectsSynchronizerOptions {
  api: MapObjectsApi;
  getPayload: (localId: string) => MapObjectWriteInput | null;
  debounceMs?: number;
  onStatusChange: (
    localId: string,
    status: ObjectSyncStatus,
    error: ApiError | null,
  ) => void;
  onObjectRemoved: (localId: string, serverId: string | null) => void;
  onUnauthorized: () => void;
}

const DEFAULT_DEBOUNCE_MS = 1000;

const SERIALIZATION_ERROR: ApiError = {
  status: 0,
  code: "VALIDATION_ERROR",
  message: "Unable to serialize map object",
};

export class MapObjectsSynchronizer {
  private readonly api: MapObjectsApi;
  private readonly getPayload: (localId: string) => MapObjectWriteInput | null;
  private readonly debounceMs: number;
  private readonly onStatusChange: MapObjectsSynchronizerOptions["onStatusChange"];
  private readonly onObjectRemoved: MapObjectsSynchronizerOptions["onObjectRemoved"];
  private readonly onUnauthorized: MapObjectsSynchronizerOptions["onUnauthorized"];
  private readonly records = new Map<string, ObjectRecord>();
  private readonly idMap = new FeatureIdMap();
  private disposed = false;

  constructor(options: MapObjectsSynchronizerOptions) {
    this.api = options.api;
    this.getPayload = options.getPayload;
    this.debounceMs = options.debounceMs ?? DEFAULT_DEBOUNCE_MS;
    this.onStatusChange = options.onStatusChange;
    this.onObjectRemoved = options.onObjectRemoved;
    this.onUnauthorized = options.onUnauthorized;
  }

  registerExisting(localIds: string[]): void {
    if (this.disposed) {
      return;
    }

    for (const localId of localIds) {
      if (this.records.has(localId)) {
        continue;
      }

      const payload = this.getPayload(localId);
      const record = createObjectRecord({
        localId,
        serverId: localId,
        kind: "existing",
        status: "saved",
        version: 0,
        lastSyncedSerialized: payload ? canonicalJson(payload) : null,
      });

      this.records.set(localId, record);
      this.idMap.registerExisting(localId);
    }
  }

  createFromDraw(localId: string): void {
    if (this.disposed || this.records.has(localId)) {
      return;
    }

    const record = createObjectRecord({
      localId,
      serverId: null,
      kind: "new",
      status: "unsaved",
      version: 1,
      lastSyncedSerialized: null,
    });

    this.records.set(localId, record);
    this.emitStatus(record, "unsaved", null);
    void this.sendCreate(localId);
  }

  markDirty(localId: string): void {
    if (this.disposed) {
      return;
    }

    const record = this.records.get(localId);

    if (!record || record.deleteRequested) {
      return;
    }

    const payload = this.getPayload(localId);

    if (!payload) {
      return;
    }

    const serialized = canonicalJson(payload);

    if (
      !record.createInFlight &&
      !record.patchInFlight &&
      record.lastSyncedSerialized === serialized
    ) {
      return;
    }

    record.version += 1;

    if (record.error) {
      return;
    }

    if (record.kind === "new" && !record.serverId) {
      if (record.createInFlight && record.status !== "saving") {
        this.updateStatus(record, "saving", null);
      }
      return;
    }

    if (!record.serverId) {
      return;
    }

    if (record.patchInFlight) {
      record.pendingPatch = true;
      this.updateStatus(record, "unsaved", null);
      return;
    }

    if (record.status !== "unsaved") {
      this.updateStatus(record, "unsaved", null);
    }

    this.scheduleTimer(record);
  }

  deleteObject(localId: string): void {
    if (this.disposed) {
      return;
    }

    const record = this.records.get(localId);

    if (!record) {
      this.onObjectRemoved(localId, null);
      return;
    }

    if (record.deleteInFlight) {
      return;
    }

    this.clearTimer(record);
    record.deleteRequested = true;
    record.error = null;

    if (!record.serverId) {
      if (record.createInFlight) {
        this.updateStatus(record, "saving", null);
        return;
      }

      this.removeRecordAndNotify(localId);
      return;
    }

    if (record.patchInFlight || record.createInFlight) {
      this.updateStatus(record, "saving", null);
      return;
    }

    void this.sendDelete(localId);
  }

  retry(): void {
    if (this.disposed) {
      return;
    }

    for (const record of Array.from(this.records.values())) {
      if (!record.error) {
        continue;
      }

      record.error = null;

      if (record.deleteRequested) {
        if (!record.serverId) {
          if (!record.createInFlight) {
            this.removeRecordAndNotify(record.localId);
          }
          continue;
        }

        if (!record.patchInFlight && !record.deleteInFlight && !record.createInFlight) {
          void this.sendDelete(record.localId);
        }
        continue;
      }

      if (!record.serverId) {
        if (!record.createInFlight && record.kind === "new") {
          void this.sendCreate(record.localId);
        }
        continue;
      }

      if (record.createInFlight) {
        continue;
      }

      if (record.patchInFlight) {
        record.pendingPatch = true;
        this.updateStatus(record, "unsaved", null);
        continue;
      }

      void this.sendUpdate(record.localId);
    }
  }

  getServerId(localId: string): string | null {
    return this.idMap.getServerId(localId);
  }

  dispose(): void {
    this.disposed = true;

    for (const record of this.records.values()) {
      this.clearTimer(record);
    }

    this.records.clear();
    this.idMap.clear();
  }

  private emitStatus(
    record: ObjectRecord,
    status: ObjectSyncStatus,
    error: ApiError | null,
  ): void {
    this.onStatusChange(record.localId, status, error);
  }

  private updateStatus(
    record: ObjectRecord,
    status: ObjectSyncStatus,
    error: ApiError | null,
  ): void {
    record.status = status;
    record.error = error;
    this.emitStatus(record, status, error);
  }

  private clearTimer(record: ObjectRecord): void {
    if (record.timer !== undefined) {
      window.clearTimeout(record.timer);
      record.timer = undefined;
    }
  }

  private scheduleTimer(record: ObjectRecord): void {
    this.clearTimer(record);
    record.timer = window.setTimeout(() => {
      record.timer = undefined;

      if (this.disposed || record.deleteRequested || record.error) {
        return;
      }

      if (!record.serverId) {
        if (record.kind === "new" && !record.createInFlight) {
          void this.sendCreate(record.localId);
        }
        return;
      }

      if (record.patchInFlight) {
        record.pendingPatch = true;
        return;
      }

      void this.sendUpdate(record.localId);
    }, this.debounceMs);
  }

  private async sendCreate(localId: string): Promise<void> {
    if (this.disposed) {
      return;
    }

    const record = this.records.get(localId);

    if (!record || record.serverId || record.createInFlight) {
      return;
    }

    const payload = this.getPayload(localId);

    if (!payload) {
      this.updateStatus(record, "error", SERIALIZATION_ERROR);
      return;
    }

    const versionAtStart = record.version;
    this.clearTimer(record);
    record.createInFlight = true;
    this.updateStatus(record, "saving", null);

    let created: GeoJsonFeature;

    try {
      created = await this.api.createObject(payload);
    } catch (error) {
      this.handleCreateError(record, error);
      return;
    }

    if (this.disposed) {
      return;
    }

    record.createInFlight = false;
    record.serverId = created.id;
    record.kind = "existing";
    this.idMap.setServerId(localId, created.id);
    record.lastSyncedSerialized = canonicalJson(payload);

    if (record.deleteRequested) {
      void this.sendDelete(localId);
      return;
    }

    if (record.version !== versionAtStart) {
      this.updateStatus(record, "unsaved", null);
      this.scheduleTimer(record);
      return;
    }

    this.updateStatus(record, "saved", null);
  }

  private handleCreateError(record: ObjectRecord, error: unknown): void {
    if (this.disposed) {
      return;
    }

    record.createInFlight = false;

    if (isApiError(error) && error.status === 401) {
      this.updateStatus(record, "error", error);
      this.onUnauthorized();
      return;
    }

    if (record.deleteRequested) {
      this.removeRecordAndNotify(record.localId);
      return;
    }

    this.updateStatus(record, "error", toApiError(error));
  }

  private async sendUpdate(localId: string): Promise<void> {
    if (this.disposed) {
      return;
    }

    const record = this.records.get(localId);

    if (
      !record ||
      !record.serverId ||
      record.patchInFlight ||
      record.deleteRequested ||
      record.error ||
      record.createInFlight
    ) {
      return;
    }

    this.clearTimer(record);
    record.pendingPatch = false;

    const payload = this.getPayload(localId);

    if (!payload) {
      this.updateStatus(record, "error", SERIALIZATION_ERROR);
      return;
    }

    const serialized = canonicalJson(payload);

    if (serialized === record.lastSyncedSerialized) {
      this.updateStatus(record, "saved", null);
      return;
    }

    const versionAtStart = record.version;
    const serverId = record.serverId;
    record.patchInFlight = true;
    this.updateStatus(record, "saving", null);

    try {
      await this.api.updateObject(serverId, payload);
    } catch (error) {
      this.handleUpdateError(record, error);
      return;
    }

    if (this.disposed) {
      return;
    }

    record.patchInFlight = false;
    record.lastSyncedSerialized = serialized;

    if (record.deleteRequested) {
      void this.sendDelete(localId);
      return;
    }

    const hasNewerChanges = record.version !== versionAtStart || record.pendingPatch;

    if (!hasNewerChanges) {
      this.updateStatus(record, "saved", null);
      return;
    }

    record.pendingPatch = false;
    this.updateStatus(record, "unsaved", null);
    void this.sendUpdate(localId);
  }

  private handleUpdateError(record: ObjectRecord, error: unknown): void {
    if (this.disposed) {
      return;
    }

    record.patchInFlight = false;

    if (isApiError(error) && error.status === 401) {
      this.updateStatus(record, "error", error);
      this.onUnauthorized();
      return;
    }

    if (
      isApiError(error) &&
      error.status === 404 &&
      error.code === "OBJECT_NOT_FOUND"
    ) {
      this.removeRecordAndNotify(record.localId);
      return;
    }

    if (record.deleteRequested) {
      record.error = null;
      void this.sendDelete(record.localId);
      return;
    }

    record.pendingPatch = false;
    this.clearTimer(record);
    this.updateStatus(record, "error", toApiError(error));
  }

  private async sendDelete(localId: string): Promise<void> {
    if (this.disposed) {
      return;
    }

    const record = this.records.get(localId);

    if (!record || !record.serverId || record.deleteInFlight) {
      return;
    }

    if (record.createInFlight || record.patchInFlight) {
      return;
    }

    this.clearTimer(record);
    const serverId = record.serverId;
    record.deleteInFlight = true;
    record.error = null;
    this.updateStatus(record, "saving", null);

    try {
      await this.api.deleteObject(serverId);
    } catch (error) {
      record.deleteInFlight = false;

      if (this.disposed) {
        return;
      }

      if (isApiError(error) && error.status === 401) {
        this.updateStatus(record, "error", error);
        this.onUnauthorized();
        return;
      }

      if (
        isApiError(error) &&
        error.status === 404 &&
        error.code === "OBJECT_NOT_FOUND"
      ) {
        this.removeRecordAndNotify(localId, serverId);
        return;
      }

      this.updateStatus(record, "error", toApiError(error));
      return;
    }

    if (this.disposed) {
      return;
    }

    record.deleteInFlight = false;
    this.removeRecordAndNotify(localId, serverId);
  }

  private removeRecordAndNotify(localId: string, explicitServerId?: string): void {
    const record = this.records.get(localId);
    const serverId =
      explicitServerId ?? record?.serverId ?? this.idMap.getServerId(localId);

    if (record) {
      this.clearTimer(record);
      this.records.delete(localId);
    }

    this.idMap.remove(localId);
    this.onObjectRemoved(localId, serverId);
  }
}
