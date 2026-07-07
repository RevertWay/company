import { appendFile, readFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import type { MemoryRecord, MemoryQuery, MemoryStore } from "../../core/memory.js";

/** Durable store: one JSON object per line (ndjson) so appends never require rewriting the file. */
export class FileBackedStore implements MemoryStore {
  constructor(private readonly filePath: string) {}

  async append(record: MemoryRecord): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });
    await appendFile(this.filePath, JSON.stringify(record) + "\n", "utf-8");
  }

  async query(filter: MemoryQuery = {}): Promise<MemoryRecord[]> {
    let raw: string;
    try {
      raw = await readFile(this.filePath, "utf-8");
    } catch {
      return [];
    }
    const records: MemoryRecord[] = raw
      .split("\n")
      .filter((line) => line.trim().length > 0)
      .map((line) => JSON.parse(line) as MemoryRecord);

    return records.filter(
      (r) =>
        (filter.capability === undefined || r.capability === filter.capability) &&
        (filter.tier === undefined || r.tier === filter.tier) &&
        (filter.providerId === undefined || r.providerId === filter.providerId)
    );
  }
}
