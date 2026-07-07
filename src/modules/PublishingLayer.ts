import type { ConfidenceScore } from "../core/confidence.js";
import type { RiskAssessment } from "../core/risk.js";

export interface PublishDecision {
  published: boolean;
  requiresHumanAction: boolean;
  reason?: string;
}

/**
 * The final gate. Confidence alone never overrides the risk gate: a HIGH
 * confidence score on a task the Risk Analyzer flagged for mandatory human
 * review still stops here (brief principle #6 wins over principle #7's
 * auto-publish path, by design).
 */
export class PublishingLayer {
  decide(confidence: ConfidenceScore, risk: RiskAssessment, qaPassed: boolean): PublishDecision {
    if (risk.requiresHumanReview) {
      return { published: false, requiresHumanAction: true, reason: "risk gate requires human sign-off regardless of confidence" };
    }
    if (!qaPassed) {
      return { published: false, requiresHumanAction: true, reason: "quality audit did not pass" };
    }
    switch (confidence.consequence) {
      case "auto_publish":
        return { published: true, requiresHumanAction: false };
      case "flag_for_review":
        return { published: false, requiresHumanAction: true, reason: "confidence MEDIUM — flagged for review before publishing" };
      case "require_human_review":
        return { published: false, requiresHumanAction: true, reason: "confidence LOW — requires human review before publishing" };
    }
  }
}
