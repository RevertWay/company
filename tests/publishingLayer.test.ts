import { describe, it, expect } from "vitest";
import { PublishingLayer } from "../src/modules/PublishingLayer.js";
import type { ConfidenceScore } from "../src/core/confidence.js";
import type { RiskAssessment } from "../src/core/risk.js";

function risk(overrides: Partial<RiskAssessment> = {}): RiskAssessment {
  return {
    taskId: "t1",
    privacyLevel: "public",
    stakes: "low",
    reversibility: "reversible",
    requiresHumanReview: false,
    requiresIndependentReview: false,
    requiresCrossVendorReview: false,
    rationale: [],
    ...overrides
  };
}

function confidence(consequence: ConfidenceScore["consequence"]): ConfidenceScore {
  return {
    level: consequence === "auto_publish" ? "HIGH" : consequence === "flag_for_review" ? "MEDIUM" : "LOW",
    evidenceConsistency: 1,
    independentReviewPassed: "not_required",
    rationale: [],
    consequence
  };
}

describe("PublishingLayer.decide", () => {
  const layer = new PublishingLayer();

  it("auto-publishes on HIGH confidence when the risk gate doesn't require human review and QA passed", () => {
    const decision = layer.decide(confidence("auto_publish"), risk(), true);
    expect(decision.published).toBe(true);
    expect(decision.requiresHumanAction).toBe(false);
  });

  it("holds for human sign-off when the risk gate requires it, even with HIGH confidence", () => {
    const decision = layer.decide(confidence("auto_publish"), risk({ requiresHumanReview: true }), true);
    expect(decision.published).toBe(false);
    expect(decision.requiresHumanAction).toBe(true);
    expect(decision.reason).toMatch(/risk gate/i);
  });

  it("holds when quality audit did not pass, regardless of confidence", () => {
    const decision = layer.decide(confidence("auto_publish"), risk(), false);
    expect(decision.published).toBe(false);
    expect(decision.reason).toMatch(/quality audit/i);
  });

  it("flags MEDIUM confidence for review instead of publishing", () => {
    const decision = layer.decide(confidence("flag_for_review"), risk(), true);
    expect(decision.published).toBe(false);
    expect(decision.requiresHumanAction).toBe(true);
    expect(decision.reason).toMatch(/MEDIUM/);
  });

  it("requires human review on LOW confidence", () => {
    const decision = layer.decide(confidence("require_human_review"), risk(), true);
    expect(decision.published).toBe(false);
    expect(decision.requiresHumanAction).toBe(true);
    expect(decision.reason).toMatch(/LOW/);
  });
});
