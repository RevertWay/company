import { Capabilities } from "../core/capabilities.js";
import type { TaskInput, TaskAnalysis } from "../core/task.js";
import type { PrivacyLevel } from "../core/risk.js";
import type { PolicyConfig } from "../core/policy.js";
import type { EvidenceItem, SupportStrength } from "../core/evidence.js";
import { ExecutionEngine, type CapabilityRunResult } from "./ExecutionEngine.js";

export interface ResearchOutcome {
  run: CapabilityRunResult;
  evidence: EvidenceItem[];
}

function strengthFromConfidence(confidence: number | undefined): SupportStrength {
  if (confidence === undefined) return "partial";
  if (confidence >= 0.75) return "direct";
  if (confidence >= 0.5) return "partial";
  return "unsupported";
}

/**
 * Gathers sources for a task via the research/fact-check capability. In this
 * reference implementation the provider's free-text answer is recorded as a
 * single evidence item per call (support strength derived from the
 * provider's self-reported confidence) — a real research provider that
 * returns structured citations would populate one EvidenceItem per source
 * URL instead, without changing anything downstream.
 */
export class ResearchEngine {
  constructor(private readonly executionEngine: ExecutionEngine) {}

  async gather(task: TaskInput, analysis: TaskAnalysis, privacyLevel: PrivacyLevel, policy: PolicyConfig, confidenceThreshold: number): Promise<ResearchOutcome> {
    const capability = analysis.category === "academic_literature" ? Capabilities.ResearchAcademic : Capabilities.ResearchWeb;

    const run = await this.executionEngine.run({
      capability,
      task,
      instructions: "Gather and cite sources relevant to this task; prefer primary/authoritative sources.",
      privacyLevel,
      policy,
      confidenceThreshold
    });

    const evidence: EvidenceItem[] = [
      {
        claim: task.text.slice(0, 200),
        source: `provider:${run.outcome.result.providerId}`,
        retrievedAt: new Date().toISOString(),
        supportStrength: strengthFromConfidence(run.outcome.result.selfReportedConfidence)
      }
    ];

    return { run, evidence };
  }
}
