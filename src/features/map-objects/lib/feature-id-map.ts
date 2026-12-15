export class FeatureIdMap {
  private readonly localToServer = new Map<string, string>();

  registerExisting(localId: string, serverId = localId): void {
    this.localToServer.set(localId, serverId);
  }

  setServerId(localId: string, serverId: string): void {
    this.localToServer.set(localId, serverId);
  }

  getServerId(localId: string): string | null {
    return this.localToServer.get(localId) ?? null;
  }

  remove(localId: string): void {
    this.localToServer.delete(localId);
  }

  clear(): void {
    this.localToServer.clear();
  }
}
