import type { ConfidenceScore, ConfidenceLevel, ConfidenceConsequence } from "../core/confidence.js";

export interface ConfidenceInputs {
  providerSelfConfidence?: number;
  evidenceConsistency?: number; // omit if the task made no checkable claims
  independentReviewPassed?: boolean; // omit if no independent review was required
}

/**
 * Aggregates every trust signal into one HIGH/MEDIUM/LOW score and the
 * routing consequence that follows from it (brief Step 5). Uses the weakest
 * signal (min), not an average — a task cannot be HIGH confidence because
 * two signals were great if the third (a failed independent review, say)
 * was bad; principle #7 ("admit uncertainty rather than fabricate
 * certainty") means the worst signal must gate the whole score.
 */
export class ConfidenceScoringEngine {
  score(inputs: ConfidenceInputs): ConfidenceScore {
    const rationale: string[] = [];

    const providerScore = inputs.providerSelfConfidence ?? 0.7;
    if (inputs.providerSelfConfidence === undefined) {
      rationale.push("provider did not report self-confidence; assumed neutral 0.7");
    } else {
      rationale.push(`provider self-reported confidence: ${inputs.providerSelfConfidence.toFixed(2)}`);
    }

    const evidenceConsistency = inputs.evidenceConsistency ?? 1;
    rationale.push(
      inputs.evidenceConsistency === undefined
        ? "no checkable claims — evidence consistency not applicable (treated as 1)"
        : `evidence consistency: ${evidenceConsistency.toFixed(2)}`
    );

    const independentReviewPassed: boolean | "not_required" = inputs.independentReviewPassed === undefined ? "not_required" : inputs.independentReviewPassed;
    const reviewScore = independentReviewPassed === false ? 0 : 1;
    rationale.push(
      independentReviewPassed === "not_required"
        ? "independent review not required for this task"
        : `independent review ${independentReviewPassed ? "passed" : "failed or was required but did not run"}`
    );

    const composite = Math.min(providerScore, evidenceConsistency, reviewScore);

    const level: ConfidenceLevel = composite >= 0.8 ? "HIGH" : composite >= 0.5 ? "MEDIUM" : "LOW";
    const consequence: ConfidenceConsequence = level === "HIGH" ? "auto_publish" : level === "MEDIUM" ? "flag_for_review" : "require_human_review";
    rationale.push(`composite score ${composite.toFixed(2)} → ${level} → ${consequence}`);

    return {
      level,
      evidenceConsistency,
      independentReviewPassed,
      providerSelfConfidence: inputs.providerSelfConfidence,
      rationale,
      consequence
    };
  }
}
