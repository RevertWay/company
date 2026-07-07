import { describe, it, expect } from "vitest";
import { TaskAnalyzer } from "../src/modules/TaskAnalyzer.js";
import { RiskAnalyzer } from "../src/modules/RiskAnalyzer.js";
import { PrivacyManager } from "../src/modules/PrivacyManager.js";
import type { Provider } from "../src/core/provider.js";

const privacyPolicy = {
  restrictedRequiresLocalOnly: true,
  sensitivePatterns: ["password", "diagnosis", "bank account"]
};

function makeProvider(id: string, vendorFamily: string, privacySafe: boolean): Provider {
  return {
    id,
    vendorFamily,
    capabilities: ["reasoning.balanced"],
    costProfile: { relativeCost: 1, relativeLatency: 1 },
    privacySafe,
    invoke: async () => ({ providerId: id, output: "x" })
  };
}

describe("RiskAnalyzer", () => {
  const analyzer = new TaskAnalyzer();
  const risk = new RiskAnalyzer();

  it("flags security tasks as critical stakes requiring human + cross-vendor review", () => {
    const analysis = analyzer.analyze({ id: "s1", text: "Review this API for security vulnerabilities." });
    const assessment = risk.assess({ id: "s1", text: "Review this API for security vulnerabilities." }, analysis, privacyPolicy);
    expect(assessment.stakes).toBe("critical");
    expect(assessment.requiresHumanReview).toBe(true);
    expect(assessment.requiresIndependentReview).toBe(true);
    expect(assessment.requiresCrossVendorReview).toBe(true);
  });

  it("marks a message containing a sensitive pattern as privacyLevel=restricted", () => {
    const input = { id: "s2", text: "Draft a reply that includes my bank account details." };
    const analysis = analyzer.analyze(input);
    const assessment = risk.assess(input, analysis, privacyPolicy);
    expect(assessment.privacyLevel).toBe("restricted");
    expect(assessment.requiresHumanReview).toBe(true);
  });

  it("treats a low-stakes writing task as reversible and not requiring human review", () => {
    const input = { id: "s3", text: "Write a short paragraph about autumn leaves." };
    const analysis = analyzer.analyze(input);
    const assessment = risk.assess(input, analysis, privacyPolicy);
    expect(assessment.stakes).toBe("low");
    expect(assessment.reversibility).toBe("reversible");
    expect(assessment.requiresHumanReview).toBe(false);
  });
});

describe("PrivacyManager", () => {
  const manager = new PrivacyManager();
  const local = makeProvider("local-a", "local", true);
  const privacySafeCloud = makeProvider("privacy-cloud", "family-f", true);
  const regularCloud = makeProvider("cloud-a", "family-a", false);

  it("restricts to local-only providers when privacyLevel is restricted", () => {
    const result = manager.filter("restricted", [local, privacySafeCloud, regularCloud], privacyPolicy);
    expect(result.allowed.map((p) => p.id)).toEqual(["local-a"]);
    expect(result.excluded.length).toBe(2);
  });

  it("allows any privacy-safe provider (local or not) when privacyLevel is sensitive", () => {
    const result = manager.filter("sensitive", [local, privacySafeCloud, regularCloud], privacyPolicy);
    expect(result.allowed.map((p) => p.id).sort()).toEqual(["local-a", "privacy-cloud"]);
  });

  it("allows everyone when privacyLevel is public", () => {
    const result = manager.filter("public", [local, privacySafeCloud, regularCloud], privacyPolicy);
    expect(result.allowed.length).toBe(3);
    expect(result.excluded.length).toBe(0);
  });
});
