import { Capabilities, type Capability } from "../core/capabilities.js";
import type { TaskInput, TaskCategory } from "../core/task.js";
import type { PrivacyLevel } from "../core/risk.js";
import type { PolicyConfig } from "../core/policy.js";
import { ExecutionEngine, type CapabilityRunResult } from "./ExecutionEngine.js";

export interface CritiqueResult {
  run: CapabilityRunResult;
  passed: boolean;
  crossVendorEnforced: boolean;
  notes: string[];
}

/** Domains that route to a named specialist reviewer instead of the generic independent critic. */
const SPECIALIST_REVIEW_CAPABILITY: Partial<Record<TaskCategory, Capability>> = {
  legal_drafting: Capabilities.LegalReview,
  academic_literature: Capabilities.AcademicReview,
  primary_sources: Capabilities.HistoricalReview
};

/**
 * Enforces brief principle #6 ("high-risk tasks require independent
 * verification") and the standing rule from §05 of the earlier design work:
 * a model never grades its own homework. When crossVendorRequired is true,
 * the reviewing provider is guaranteed — by construction, via
 * ExecutionEngine's excludeVendorFamilies — to come from a different vendor
 * family than whoever produced the work under review.
 */
export class IndependentCritic {
  constructor(private readonly executionEngine: ExecutionEngine) {}

  async critique(params: {
    task: TaskInput;
    category: TaskCategory;
    output: string;
    authorVendorFamily: string;
    crossVendorRequired: boolean;
    privacyLevel: PrivacyLevel;
    policy: PolicyConfig;
    confidenceThreshold: number;
  }): Promise<CritiqueResult> {
    const capability = SPECIALIST_REVIEW_CAPABILITY[params.category] ?? Capabilities.IndependentReview;
    const notes: string[] = [];

    const run = await this.executionEngine.run({
      capability,
      task: params.task,
      instructions: `Critique the following output independently and flag anything unsupported, wrong, or risky:\n\n${params.output}`,
      privacyLevel: params.privacyLevel,
      policy: params.policy,
      confidenceThreshold: params.confidenceThreshold,
      excludeVendorFamilies: params.crossVendorRequired ? [params.authorVendorFamily] : []
    });

    if (params.crossVendorRequired) {
      notes.push(`cross-vendor review enforced against author family "${params.authorVendorFamily}"`);
    }

    const passed = !run.outcome.exhausted && (run.outcome.result.selfReportedConfidence ?? 1) >= params.confidenceThreshold;
    if (!passed) notes.push("critic did not clear the confidence bar — treat as a failed review, not a pass");

    return { run, passed, crossVendorEnforced: params.crossVendorRequired, notes };
  }
}
