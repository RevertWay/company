import type { TaskCategory } from "./task.js";
import type { Capability } from "./capabilities.js";
import type { RoutingTier } from "./routing.js";
import type { ConfidenceLevel } from "./confidence.js";

export type RunOutcome = "success" | "escalated_exhausted" | "human_required";

export interface MemoryRecord {
  taskId: string;
  category: TaskCategory;
  capability: Capability;
  providerId: string;
  tier: RoutingTier;
  escalations: number;
  confidenceLevel: ConfidenceLevel;
  outcome: RunOutcome;
  timestamp: string;
}

export interface MemoryQuery {
  capability?: Capability;
  tier?: RoutingTier;
  providerId?: string;
}

/** Pluggable persistence — swap the backing store without touching MemoryLayer's callers. */
export interface MemoryStore {
  append(record: MemoryRecord): Promise<void>;
  query(filter?: MemoryQuery): Promise<MemoryRecord[]>;
}
