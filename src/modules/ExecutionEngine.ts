import type { Capability } from "../core/capabilities.js";
import type { TaskInput } from "../core/task.js";
import type { PrivacyLevel } from "../core/risk.js";
import type { PolicyConfig } from "../core/policy.js";
import type { EvidenceItem } from "../core/evidence.js";
import type { RoutingDecision } from "../core/routing.js";
import { CapabilityRouter } from "./CapabilityRouter.js";
import { CostOptimizer, type EscalationOutcome } from "./CostOptimizer.js";

export interface CapabilityRunResult {
  decision: RoutingDecision;
  outcome: EscalationOutcome;
}

/**
 * The single place that turns "I need capability X done" into a routed,
 * escalation-managed provider call. Every stage that talks to a provider —
 * execution, research, critique, verification, humanization, QA — goes
 * through this rather than calling CapabilityRouter/CostOptimizer directly,
 * so there is exactly one code path to audit for routing correctness.
 */
export class ExecutionEngine {
  constructor(
    private readonly router: CapabilityRouter,
    private readonly costOptimizer: CostOptimizer = new CostOptimizer()
  ) {}

  async run(params: {
    capability: Capability;
    task: TaskInput;
    instructions: string;
    privacyLevel: PrivacyLevel;
    policy: PolicyConfig;
    confidenceThreshold: number;
    evidence?: EvidenceItem[];
    /** Used by IndependentCritic to enforce "reviewer must not share a vendor family with the author." */
    excludeVendorFamilies?: string[];
  }): Promise<CapabilityRunResult> {
    const routed = this.router.route(params.capability, params.privacyLevel, params.policy);

    const exclude = new Set(params.excludeVendorFamilies ?? []);
    const decision = exclude.size === 0
      ? routed
      : {
          ...routed,
          candidates: routed.candidates.filter((c) => !exclude.has(c.provider.vendorFamily)),
          excluded: [
            ...routed.excluded,
            ...routed.candidates
              .filter((c) => exclude.has(c.provider.vendorFamily))
              .map((c) => ({ providerId: c.provider.id, reason: `excluded: shares vendor family "${c.provider.vendorFamily}" with the author` }))
          ]
        };

    const outcome = await this.costOptimizer.runWithEscalation(
      decision.candidates,
      (candidate) =>
        candidate.provider.invoke({
          task: params.task,
          capability: params.capability,
          instructions: params.instructions,
          evidence: params.evidence
        }),
      params.confidenceThreshold,
      params.policy.cost.maxEscalations
    );

    return { decision, outcome };
  }
}

/** Maps risk stakes to the confidence bar a capability run must clear (brief's factor #8). */
export function confidenceThresholdForStakes(stakes: "low" | "medium" | "high" | "critical"): number {
  switch (stakes) {
    case "critical":
      return 0.9;
    case "high":
      return 0.8;
    case "medium":
      return 0.65;
    case "low":
      return 0.5;
  }
}
