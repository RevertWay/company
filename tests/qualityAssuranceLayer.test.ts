import { describe, it, expect } from "vitest";
import { QualityAssuranceLayer } from "../src/modules/QualityAssuranceLayer.js";
import type { RiskAssessment } from "../src/core/risk.js";
import type { CritiqueResult } from "../src/modules/IndependentCritic.js";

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

describe("QualityAssuranceLayer.audit", () => {
  const layer = new QualityAssuranceLayer();

  it("passes when output is non-empty and no review was required", () => {
    const result = layer.audit({ output: "hello", risk: risk() });
    expect(result.passed).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it("flags empty output", () => {
    const result = layer.audit({ output: "   ", risk: risk() });
    expect(result.passed).toBe(false);
    expect(result.issues).toContain("output is empty");
  });

  it("surfaces verification issues, prefixed", () => {
    const result = layer.audit({
      output: "hello",
      risk: risk(),
      verification: { evidenceConsistency: 0.4, issues: ["2 items below bar"] }
    });
    expect(result.passed).toBe(false);
    expect(result.issues).toContain("verification: 2 items below bar");
  });

  it("fails when independent review was required but never ran", () => {
    const result = layer.audit({ output: "hello", risk: risk({ requiresIndependentReview: true }) });
    expect(result.passed).toBe(false);
    expect(result.issues).toContain("independent review was required but never ran");
  });

  it("fails when the critique ran but did not pass", () => {
    const critique = { passed: false } as CritiqueResult;
    const result = layer.audit({ output: "hello", risk: risk({ requiresIndependentReview: true }), critique });
    expect(result.passed).toBe(false);
    expect(result.issues).toContain("independent critique did not pass");
  });

  it("passes when the critique ran and did pass", () => {
    const critique = { passed: true } as CritiqueResult;
    const result = layer.audit({ output: "hello", risk: risk({ requiresIndependentReview: true }), critique });
    expect(result.passed).toBe(true);
  });
});
