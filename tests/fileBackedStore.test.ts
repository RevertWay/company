import { describe, it, expect, afterEach } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FileBackedStore } from "../src/modules/stores/FileBackedStore.js";
import type { MemoryRecord } from "../src/core/memory.js";

function record(overrides: Partial<MemoryRecord> = {}): MemoryRecord {
  return {
    taskId: "t1",
    category: "general",
    capability: "reasoning.balanced",
    providerId: "local-a",
    tier: "cheapest",
    escalations: 0,
    confidenceLevel: "HIGH",
    outcome: "success",
    timestamp: new Date().toISOString(),
    ...overrides
  };
}

describe("FileBackedStore", () => {
  let dir: string;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  it("returns an empty array when the backing file doesn't exist yet", async () => {
    dir = mkdtempSync(join(tmpdir(), "aios-store-"));
    const store = new FileBackedStore(join(dir, "nested", "memory.ndjson"));
    expect(await store.query()).toEqual([]);
  });

  it("round-trips appended records as ndjson and filters on query", async () => {
    dir = mkdtempSync(join(tmpdir(), "aios-store-"));
    const store = new FileBackedStore(join(dir, "memory.ndjson"));

    await store.append(record({ taskId: "a", providerId: "local-a" }));
    await store.append(record({ taskId: "b", providerId: "cloud-b", tier: "primary" }));

    expect((await store.query()).length).toBe(2);
    expect((await store.query({ providerId: "cloud-b" })).map((r) => r.taskId)).toEqual(["b"]);
    expect((await store.query({ tier: "primary" })).map((r) => r.taskId)).toEqual(["b"]);
  });
});
