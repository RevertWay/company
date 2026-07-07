import type { VerificationResult } from "./VerificationEngine.js";
import type { CritiqueResult } from "./IndependentCritic.js";
import type { RiskAssessment } from "../core/risk.js";

export interface QualityAuditResult {
  passed: boolean;
  issues: string[];
}

/**
 * Final compliance sweep before confidence scoring: did every gate that was
 * supposed to run actually pass, and is there anything structurally wrong
 * with the output itself? This layer does not re-judge content quality —
 * that's IndependentCritic/VerificationEngine's job — it checks that their
 * results were satisfied.
 */
export class QualityAssuranceLayer {
  audit(params: {
    output: string;
    risk: RiskAssessment;
    verification?: VerificationResult;
    critique?: CritiqueResult;
  }): QualityAuditResult {
    const issues: string[] = [];

    if (!params.output || params.output.trim().length === 0) {
      issues.push("output is empty");
    }

    if (params.verification && params.verification.issues.length > 0) {
      issues.push(...params.verification.issues.map((i) => `verification: ${i}`));
    }

    if (params.risk.requiresIndependentReview) {
      if (!params.critique) {
        issues.push("independent review was required but never ran");
      } else if (!params.critique.passed) {
        issues.push("independent critique did not pass");
      }
    }

    return { passed: issues.length === 0, issues };
  }
}
