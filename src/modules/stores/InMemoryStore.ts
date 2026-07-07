import type { MemoryRecord, MemoryQuery, MemoryStore } from "../../core/memory.js";

/** Default store — process-lifetime only. Fine for tests/examples and for a first deployment. */
export class InMemoryStore implements MemoryStore {
  private records: MemoryRecord[] = [];

  async append(record: MemoryRecord): Promise<void> {
    this.records.push(record);
  }

  async query(filter: MemoryQuery = {}): Promise<MemoryRecord[]> {
    return this.records.filter(
      (r) =>
        (filter.capability === undefined || r.capability === filter.capability) &&
        (filter.tier === undefined || r.tier === filter.tier) &&
        (filter.providerId === undefined || r.providerId === filter.providerId)
    );
  }
}
