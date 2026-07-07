import type { Capability } from "./capabilities.js";
import type { TaskInput } from "./task.js";
import type { EvidenceItem } from "./evidence.js";

export interface ProviderCostProfile {
  /** Unitless; 1 = cheapest tier available for this capability. Used only to order the escalation ladder. */
  relativeCost: number;
  /** Unitless; higher = slower. Used only to break ties under time pressure. */
  relativeLatency: number;
}

export interface ProviderRequest {
  task: TaskInput;
  capability: Capability;
  instructions: string;
  evidence?: EvidenceItem[];
}

export interface ProviderResult {
  providerId: string;
  output: string;
  /** 0..1. Optional — not every provider can self-report confidence. */
  selfReportedConfidence?: number;
  metadata?: Record<string, unknown>;
}

/**
 * Every capability provider — cloud model, local model, or non-model tool —
 * implements this single interface. The orchestration core only ever depends
 * on this shape, never on a vendor SDK.
 */
export interface Provider {
  /** Stable identifier, e.g. "reasoner-a". Never branch core logic on this string. */
  id: string;
  /**
   * Opaque label used ONLY by the vendor-diversity check (a critic must not
   * share a vendorFamily with the provider it is reviewing). Not used for
   * routing or capability matching.
   */
  vendorFamily: string;
  capabilities: Capability[];
  costProfile: ProviderCostProfile;
  /** True if the provider is contractually/technically no-train and (for "restricted") never leaves the device. */
  privacySafe: boolean;
  invoke(request: ProviderRequest): Promise<ProviderResult>;
}
