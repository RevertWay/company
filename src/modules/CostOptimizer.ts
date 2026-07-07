import type { RoutingCandidate } from "../core/routing.js";
import type { ProviderResult } from "../core/provider.js";

export interface EscalationOutcome {
  result: ProviderResult;
  candidateTried: RoutingCandidate;
  escalations: number;
  /** True if every candidate was tried and none cleared the confidence threshold. */
  exhausted: boolean;
  attempts: { candidate: RoutingCandidate; result: ProviderResult }[];
}

/**
 * Implements the escalation ladder (§04/stage-5): start at the cheapest
 * candidate believed capable of the task, escalate one tier at a time on low
 * confidence, and stop after `maxEscalations` — total cost of task includes
 * every failed attempt, not just the token price of the winning one.
 */
export class CostOptimizer {
  async runWithEscalation(
    candidates: RoutingCandidate[],
    invoke: (candidate: RoutingCandidate) => Promise<ProviderResult>,
    confidenceThreshold: number,
    maxEscalations: number
  ): Promise<EscalationOutcome> {
    if (candidates.length === 0) {
      throw new Error("CostOptimizer received zero eligible candidates — nothing survived routing/privacy filtering.");
    }

    const attempts: { candidate: RoutingCandidate; result: ProviderResult }[] = [];
    const ceiling = Math.min(candidates.length, maxEscalations + 1);

    for (let i = 0; i < ceiling; i++) {
      const candidate = candidates[i]!;
      const result = await invoke(candidate);
      attempts.push({ candidate, result });

      const confidence = result.selfReportedConfidence;
      const meetsBar = confidence === undefined || confidence >= confidenceThreshold;
      if (meetsBar) {
        return { result, candidateTried: candidate, escalations: i, exhausted: false, attempts };
      }
    }

    const last = attempts[attempts.length - 1]!;
    return { result: last.result, candidateTried: last.candidate, escalations: attempts.length - 1, exhausted: true, attempts };
  }
}
