export type ConfidenceLevel = "HIGH" | "MEDIUM" | "LOW";
export type ConfidenceConsequence = "auto_publish" | "flag_for_review" | "require_human_review";

export interface ConfidenceScore {
  level: ConfidenceLevel;
  evidenceConsistency: number; // 0..1
  independentReviewPassed: boolean | "not_required";
  providerSelfConfidence?: number;
  rationale: string[];
  consequence: ConfidenceConsequence;
}
