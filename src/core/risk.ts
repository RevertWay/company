export type PrivacyLevel = "public" | "internal" | "sensitive" | "restricted";
export type Stakes = "low" | "medium" | "high" | "critical";
export type Reversibility = "reversible" | "hard_to_reverse" | "irreversible";

/**
 * Output of the Risk Analyzer. This gate runs independently of task category —
 * two tasks in the same category can land on opposite sides of every field here.
 */
export interface RiskAssessment {
  taskId: string;
  privacyLevel: PrivacyLevel;
  stakes: Stakes;
  reversibility: Reversibility;
  requiresHumanReview: boolean;
  requiresIndependentReview: boolean;
  /** Independent review must come from a different vendor family than the author. */
  requiresCrossVendorReview: boolean;
  rationale: string[];
}
