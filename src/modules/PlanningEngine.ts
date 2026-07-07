import type { TaskAnalysis, TaskCategory } from "../core/task.js";
import type { RiskAssessment } from "../core/risk.js";
import type { ExecutionPlan, StageName } from "../core/plan.js";

const PUBLIC_FACING_CATEGORIES = new Set<TaskCategory>([
  "writing",
  "editing",
  "marketing",
  "social_media",
  "seo",
  "publishing",
  "translation",
  "humanization"
]);

/**
 * Builds the ordered stage list for one task (§04/stage-4 → the diagram in
 * Step 4 of the brief). Stages before "execution" and after "quality_audit"
 * are fixed; everything in between is switched on only when the task
 * analysis or risk assessment actually calls for it — a trivial low-stakes
 * task should not pay for a research pass or an independent critic it
 * doesn't need.
 */
export class PlanningEngine {
  build(analysis: TaskAnalysis, risk: RiskAssessment): ExecutionPlan {
    const rationale: string[] = [];
    const stages: StageName[] = ["task_analysis", "risk_assessment", "planning", "capability_assignment"];

    if (analysis.needsInternet) {
      stages.push("research");
      rationale.push("research stage added: task needs internet/live grounding");
    }

    stages.push("execution");

    if (risk.requiresIndependentReview) {
      stages.push("independent_critique");
      rationale.push("independent critique added: risk assessment requires it" + (risk.requiresCrossVendorReview ? " (cross-vendor)" : ""));
    }

    if (analysis.containsCheckableClaims || analysis.needsCitations) {
      stages.push("verification");
      rationale.push("verification added: output contains claims that need an evidence check");
    }

    if (PUBLIC_FACING_CATEGORIES.has(analysis.category)) {
      stages.push("humanization");
      rationale.push(`humanization considered for public-facing category "${analysis.category}" (policy gate applies inside the stage)`);
    }

    stages.push("quality_audit", "confidence_scoring", "publish");

    return { taskId: analysis.taskId, stages, rationale };
  }
}
