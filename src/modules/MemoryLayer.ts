import type { MemoryRecord, MemoryQuery, MemoryStore, RunOutcome } from "../core/memory.js";
import type { TaskCategory } from "../core/task.js";
import type { Capability } from "../core/capabilities.js";
import type { RoutingCandidate } from "../core/routing.js";
import type { ConfidenceLevel } from "../core/confidence.js";
import { InMemoryStore } from "./stores/InMemoryStore.js";

/**
 * Records what actually happened on every task. This is the ledger the
 * Learning Layer reads to move routing decisions from "best guess written in
 * a config file" to "measured against outcomes" — see brief principle #10.
 */
export class MemoryLayer {
  constructor(private readonly store: MemoryStore = new InMemoryStore()) {}

  async recordCapabilityRun(params: {
    taskId: string;
    category: TaskCategory;
    capability: Capability;
    candidate: RoutingCandidate;
    escalations: number;
    confidenceLevel: ConfidenceLevel;
    outcome: RunOutcome;
  }): Promise<void> {
    const record: MemoryRecord = {
      taskId: params.taskId,
      category: params.category,
      capability: params.capability,
      providerId: params.candidate.provider.id,
      tier: params.candidate.tier,
      escalations: params.escalations,
      confidenceLevel: params.confidenceLevel,
      outcome: params.outcome,
      timestamp: new Date().toISOString()
    };
    await this.store.append(record);
  }

  async history(filter?: MemoryQuery): Promise<MemoryRecord[]> {
    return this.store.query(filter);
  }
}
