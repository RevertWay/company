import { describe, it, expect } from "vitest";
import { ProviderRegistry } from "../src/providers/ProviderRegistry.js";
import { CapabilityRouter } from "../src/modules/CapabilityRouter.js";
import type { Provider } from "../src/core/provider.js";
import type { CapabilityRegistry } from "../src/core/registry.js";
import type { PolicyConfig } from "../src/core/policy.js";

function provider(id: string): Provider {
  return {
    id,
    vendorFamily: "family-x",
    capabilities: ["reasoning.balanced"],
    costProfile: { relativeCost: 1, relativeLatency: 1 },
    privacySafe: false,
    invoke: async () => ({ providerId: id, output: "x" })
  };
}

const registry: CapabilityRegistry = {
  roles: [{ capability: "reasoning.balanced", primary: ["p"], secondary: ["s"], cheapest: ["c"] }]
};

function policy(startTier: PolicyConfig["cost"]["startTier"]): PolicyConfig {
  return {
    humanization: { enabled: true, allowedWhen: "user_authored_or_substantively_edited", disallowedContexts: [] },
    evidence: { minSupportStrength: "partial", requireSourceForEveryClaim: true },
    citation: { style: "harvard", requireForCategories: [] },
    internet: { defaultAllowed: true, requiredForCheckableClaims: true },
    privacy: { restrictedRequiresLocalOnly: true, sensitivePatterns: [] },
    academic: { requireCitationTrail: true, requireIndependentAcademicReview: true },
    security: { requireIndependentReviewForCode: true, requireHumanSignOffBeforeShip: true },
    cost: { maxEscalations: 2, startTier }
  };
}

function makeRouter(): CapabilityRouter {
  const providerRegistry = new ProviderRegistry();
  providerRegistry.register(provider("p"));
  providerRegistry.register(provider("s"));
  providerRegistry.register(provider("c"));
  return new CapabilityRouter(providerRegistry, registry);
}

describe("CapabilityRouter.route", () => {
  it("orders candidates cheapest-first when cost.startTier is 'cheapest'", () => {
    const decision = makeRouter().route("reasoning.balanced", "public", policy("cheapest"));
    expect(decision.candidates.map((c) => c.provider.id)).toEqual(["c", "s", "p"]);
  });

  it("orders candidates primary-first when cost.startTier is 'primary'", () => {
    const decision = makeRouter().route("reasoning.balanced", "public", policy("primary"));
    expect(decision.candidates.map((c) => c.provider.id)).toEqual(["p", "s", "c"]);
  });

  it("throws a descriptive error when the capability has no registry entry at all", () => {
    const router = makeRouter();
    expect(() => router.route("does.not.exist", "public", policy("cheapest"))).toThrow(/capability registry has no entry/i);
  });

  it("applies the privacy gate before ordering, excluding ineligible providers", () => {
    const decision = makeRouter().route("reasoning.balanced", "restricted", policy("cheapest"));
    expect(decision.candidates).toEqual([]);
    expect(decision.excluded.length).toBe(3);
  });
});
