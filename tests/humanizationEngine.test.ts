import { describe, it, expect } from "vitest";
import { ProviderRegistry } from "../src/providers/ProviderRegistry.js";
import { CapabilityRouter } from "../src/modules/CapabilityRouter.js";
import { ExecutionEngine } from "../src/modules/ExecutionEngine.js";
import { HumanizationEngine } from "../src/modules/HumanizationEngine.js";
import type { Provider } from "../src/core/provider.js";
import type { CapabilityRegistry } from "../src/core/registry.js";
import type { PolicyConfig } from "../src/core/policy.js";

function humanizerProvider(): Provider {
  return {
    id: "humanizer-a",
    vendorFamily: "family-g",
    capabilities: ["humanize"],
    costProfile: { relativeCost: 1, relativeLatency: 1 },
    privacySafe: false,
    invoke: async (req) => ({ providerId: "humanizer-a", output: `humanized: ${req.instructions}`, selfReportedConfidence: 0.9 })
  };
}

const registry: CapabilityRegistry = { roles: [{ capability: "humanize", primary: ["humanizer-a"], secondary: [], cheapest: [] }] };

function policy(overrides: Partial<PolicyConfig["humanization"]> = {}): PolicyConfig {
  return {
    humanization: {
      enabled: true,
      allowedWhen: "user_authored_or_substantively_edited",
      disallowedContexts: ["academic_submission_without_disclosure"],
      ...overrides
    },
    evidence: { minSupportStrength: "partial", requireSourceForEveryClaim: true },
    citation: { style: "harvard", requireForCategories: [] },
    internet: { defaultAllowed: true, requiredForCheckableClaims: true },
    privacy: { restrictedRequiresLocalOnly: true, sensitivePatterns: [] },
    academic: { requireCitationTrail: true, requireIndependentAcademicReview: true },
    security: { requireIndependentReviewForCode: true, requireHumanSignOffBeforeShip: true },
    cost: { maxEscalations: 2, startTier: "primary" }
  };
}

function makeEngine(): HumanizationEngine {
  const providerRegistry = new ProviderRegistry();
  providerRegistry.register(humanizerProvider());
  const router = new CapabilityRouter(providerRegistry, registry);
  return new HumanizationEngine(new ExecutionEngine(router));
}

describe("HumanizationEngine.apply — the ethical policy gate", () => {
  it("does not humanize by default when authorship isn't flagged, even for eligible-looking content", async () => {
    const engine = makeEngine();
    const result = await engine.apply({
      task: { id: "t1", text: "draft" },
      output: "original output",
      privacyLevel: "public",
      policy: policy(),
      confidenceThreshold: 0.6
    });
    expect(result.applied).toBe(false);
    expect(result.output).toBe("original output");
    expect(result.reason).toMatch(/userAuthoredOrEdited/);
  });

  it("humanizes when the task is explicitly flagged as user-authored/edited", async () => {
    const engine = makeEngine();
    const result = await engine.apply({
      task: { id: "t2", text: "draft", context: { userAuthoredOrEdited: true } },
      output: "original output",
      privacyLevel: "public",
      policy: policy(),
      confidenceThreshold: 0.6
    });
    expect(result.applied).toBe(true);
    expect(result.output).toContain("humanized:");
  });

  it("refuses even user-authored content in a disallowed context (e.g. undisclosed academic submission)", async () => {
    const engine = makeEngine();
    const result = await engine.apply({
      task: { id: "t3", text: "draft", context: { userAuthoredOrEdited: true, disallowedContext: "academic_submission_without_disclosure" } },
      output: "original output",
      privacyLevel: "public",
      policy: policy(),
      confidenceThreshold: 0.6
    });
    expect(result.applied).toBe(false);
    expect(result.reason).toMatch(/disallowed context/);
  });

  it("does nothing when the humanization policy is disabled entirely", async () => {
    const engine = makeEngine();
    const result = await engine.apply({
      task: { id: "t4", text: "draft", context: { userAuthoredOrEdited: true } },
      output: "original output",
      privacyLevel: "public",
      policy: policy({ enabled: false }),
      confidenceThreshold: 0.6
    });
    expect(result.applied).toBe(false);
    expect(result.reason).toMatch(/disabled/);
  });
});
