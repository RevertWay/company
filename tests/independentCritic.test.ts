import { describe, it, expect } from "vitest";
import { ProviderRegistry } from "../src/providers/ProviderRegistry.js";
import { CapabilityRouter } from "../src/modules/CapabilityRouter.js";
import { ExecutionEngine } from "../src/modules/ExecutionEngine.js";
import { IndependentCritic } from "../src/modules/IndependentCritic.js";
import type { Provider } from "../src/core/provider.js";
import type { CapabilityRegistry } from "../src/core/registry.js";
import type { PolicyConfig } from "../src/core/policy.js";

function provider(id: string, vendorFamily: string): Provider {
  return {
    id,
    vendorFamily,
    capabilities: ["review.independent"],
    costProfile: { relativeCost: 1, relativeLatency: 1 },
    privacySafe: false,
    invoke: async () => ({ providerId: id, output: `critique from ${id}`, selfReportedConfidence: 0.9 })
  };
}

const registry: CapabilityRegistry = {
  roles: [{ capability: "review.independent", primary: ["critic-same-vendor", "critic-other-vendor"], secondary: [], cheapest: [] }]
};

const policy: PolicyConfig = {
  humanization: { enabled: true, allowedWhen: "user_authored_or_substantively_edited", disallowedContexts: [] },
  evidence: { minSupportStrength: "partial", requireSourceForEveryClaim: true },
  citation: { style: "harvard", requireForCategories: [] },
  internet: { defaultAllowed: true, requiredForCheckableClaims: true },
  privacy: { restrictedRequiresLocalOnly: true, sensitivePatterns: [] },
  academic: { requireCitationTrail: true, requireIndependentAcademicReview: true },
  security: { requireIndependentReviewForCode: true, requireHumanSignOffBeforeShip: true },
  cost: { maxEscalations: 2, startTier: "primary" }
};

describe("IndependentCritic cross-vendor enforcement", () => {
  it("never selects a reviewer that shares the author's vendor family when cross-vendor review is required", async () => {
    const providerRegistry = new ProviderRegistry();
    providerRegistry.register(provider("critic-same-vendor", "family-a"));
    providerRegistry.register(provider("critic-other-vendor", "family-b"));

    const router = new CapabilityRouter(providerRegistry, registry);
    const executionEngine = new ExecutionEngine(router);
    const critic = new IndependentCritic(executionEngine);

    const result = await critic.critique({
      task: { id: "t1", text: "Check this security fix." },
      category: "security",
      output: "the fix under review",
      authorVendorFamily: "family-a",
      crossVendorRequired: true,
      privacyLevel: "public",
      policy,
      confidenceThreshold: 0.6
    });

    expect(result.run.outcome.result.providerId).toBe("critic-other-vendor");
    expect(result.crossVendorEnforced).toBe(true);
  });

  it("allows the same-vendor reviewer when cross-vendor review is not required", async () => {
    const providerRegistry = new ProviderRegistry();
    providerRegistry.register(provider("critic-same-vendor", "family-a"));

    const soloRegistry: CapabilityRegistry = {
      roles: [{ capability: "review.independent", primary: ["critic-same-vendor"], secondary: [], cheapest: [] }]
    };
    const router = new CapabilityRouter(providerRegistry, soloRegistry);
    const executionEngine = new ExecutionEngine(router);
    const critic = new IndependentCritic(executionEngine);

    const result = await critic.critique({
      task: { id: "t2", text: "Give a second opinion on this copy edit." },
      category: "quality_assurance",
      output: "the copy under review",
      authorVendorFamily: "family-a",
      crossVendorRequired: false,
      privacyLevel: "public",
      policy,
      confidenceThreshold: 0.6
    });

    expect(result.run.outcome.result.providerId).toBe("critic-same-vendor");
  });
});
