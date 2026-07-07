import type { TaskInput, TaskAnalysis, TaskCategory } from "../core/task.js";
import type { RiskAssessment, PrivacyLevel, Stakes, Reversibility } from "../core/risk.js";
import type { PrivacyPolicyConfig } from "../core/policy.js";

const CRITICAL_STAKES = new Set<TaskCategory>(["security", "legal_drafting"]);
const HIGH_STAKES = new Set<TaskCategory>(["architecture", "finance", "business_planning", "publishing", "risk_assessment", "primary_sources", "academic_literature"]);
const LOW_STAKES = new Set<TaskCategory>(["email", "scheduling", "knowledge_management", "editing", "writing", "humanization", "customer_support", "general"]);

const IRREVERSIBLE = new Set<TaskCategory>(["publishing", "social_media"]);
const HARD_TO_REVERSE = new Set<TaskCategory>(["marketing", "legal_drafting", "finance", "security", "automation", "business_planning"]);

const SENSITIVE_CATEGORIES = new Set<TaskCategory>(["finance", "email", "customer_support", "knowledge_management"]);
const INTERNAL_CATEGORIES = new Set<TaskCategory>(["business_planning", "project_management"]);

const CROSS_VENDOR_CATEGORIES = new Set<TaskCategory>(["security", "legal_drafting", "academic_literature", "primary_sources"]);
const INDEPENDENT_REVIEW_CATEGORIES = new Set<TaskCategory>([
  "security",
  "legal_drafting",
  "critical_review",
  "devils_advocate",
  "risk_assessment",
  "architecture",
  "academic_literature",
  "primary_sources"
]);

/**
 * Assesses stakes, reversibility and privacy independently of what the
 * Capability Router will later pick — this is the gate from §04/stage-3 of
 * the design brief: reversibility and exposure decide human/cross-vendor
 * review requirements *before* any model-quality question is asked.
 */
export class RiskAnalyzer {
  assess(input: TaskInput, analysis: TaskAnalysis, privacyPolicy: PrivacyPolicyConfig): RiskAssessment {
    const rationale: string[] = [];

    const privacyLevel = this.classifyPrivacy(input, analysis.category, privacyPolicy, rationale);
    const stakes = this.classifyStakes(analysis.category, rationale);
    const reversibility = this.classifyReversibility(analysis.category, rationale);

    const requiresHumanReview =
      stakes === "high" ||
      stakes === "critical" ||
      reversibility === "hard_to_reverse" ||
      reversibility === "irreversible" ||
      privacyLevel === "restricted" ||
      analysis.needsHumanReviewHint;
    if (requiresHumanReview) rationale.push("human review required by stakes/reversibility/privacy/category hint");

    const requiresIndependentReview =
      stakes === "high" || stakes === "critical" || INDEPENDENT_REVIEW_CATEGORIES.has(analysis.category) || analysis.needsMultipleOpinions;
    if (requiresIndependentReview) rationale.push("independent critique required");

    const requiresCrossVendorReview =
      requiresIndependentReview && (stakes === "critical" || stakes === "high" || CROSS_VENDOR_CATEGORIES.has(analysis.category));
    if (requiresCrossVendorReview) rationale.push("independent critique must come from a different vendor family than the author");

    return {
      taskId: input.id,
      privacyLevel,
      stakes,
      reversibility,
      requiresHumanReview,
      requiresIndependentReview,
      requiresCrossVendorReview,
      rationale
    };
  }

  private classifyPrivacy(
    input: TaskInput,
    category: TaskCategory,
    policy: PrivacyPolicyConfig,
    rationale: string[]
  ): PrivacyLevel {
    const haystack = `${input.text} ${JSON.stringify(input.context ?? {})}`;
    const matched = policy.sensitivePatterns.find((pattern) => new RegExp(pattern, "i").test(haystack));
    if (matched) {
      rationale.push(`privacy=restricted — matched sensitive pattern /${matched}/`);
      return "restricted";
    }
    if (SENSITIVE_CATEGORIES.has(category)) {
      rationale.push(`privacy=sensitive — category "${category}" typically carries personal data`);
      return "sensitive";
    }
    if (INTERNAL_CATEGORIES.has(category)) {
      rationale.push(`privacy=internal — category "${category}" is internal-only by default`);
      return "internal";
    }
    return "public";
  }

  private classifyStakes(category: TaskCategory, rationale: string[]): Stakes {
    if (CRITICAL_STAKES.has(category)) {
      rationale.push(`stakes=critical for category "${category}"`);
      return "critical";
    }
    if (HIGH_STAKES.has(category)) {
      rationale.push(`stakes=high for category "${category}"`);
      return "high";
    }
    if (LOW_STAKES.has(category)) {
      rationale.push(`stakes=low for category "${category}"`);
      return "low";
    }
    rationale.push(`stakes=medium (default) for category "${category}"`);
    return "medium";
  }

  private classifyReversibility(category: TaskCategory, rationale: string[]): Reversibility {
    if (IRREVERSIBLE.has(category)) {
      rationale.push(`reversibility=irreversible for category "${category}"`);
      return "irreversible";
    }
    if (HARD_TO_REVERSE.has(category)) {
      rationale.push(`reversibility=hard_to_reverse for category "${category}"`);
      return "hard_to_reverse";
    }
    rationale.push(`reversibility=reversible (default) for category "${category}"`);
    return "reversible";
  }
}
