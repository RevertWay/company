import { describe, it, expect } from "vitest";
import { CostOptimizer } from "../src/modules/CostOptimizer.js";
import type { RoutingCandidate } from "../src/core/routing.js";
import type { Provider, ProviderResult } from "../src/core/provider.js";

function candidate(id: string, tier: RoutingCandidate["tier"]): RoutingCandidate {
  const provider: Provider = {
    id,
    vendorFamily: "family-x",
    capabilities: ["reasoning.balanced"],
    costProfile: { relativeCost: 1, relativeLatency: 1 },
    privacySafe: false,
    invoke: async () => ({ providerId: id, output: `output from ${id}` })
  };
  return { provider, tier };
}

describe("CostOptimizer.runWithEscalation", () => {
  it("stops at the first candidate that clears the confidence bar", async () => {
    const optimizer = new CostOptimizer();
    const candidates = [candidate("cheapest", "cheapest"), candidate("secondary", "secondary"), candidate("primary", "primary")];

    const results: Record<string, ProviderResult> = {
      cheapest: { providerId: "cheapest", output: "ok", selfReportedConfidence: 0.9 }
    };

    const outcome = await optimizer.runWithEscalation(
      candidates,
      async (c) => results[c.provider.id] ?? { providerId: c.provider.id, output: "unused" },
      0.6,
      2
    );

    expect(outcome.escalations).toBe(0);
    expect(outcome.exhausted).toBe(false);
    expect(outcome.candidateTried.provider.id).toBe("cheapest");
  });

  it("escalates through tiers until confidence clears the bar", async () => {
    const optimizer = new CostOptimizer();
    const candidates = [candidate("cheapest", "cheapest"), candidate("secondary", "secondary"), candidate("primary", "primary")];

    const confidenceById: Record<string, number> = { cheapest: 0.3, secondary: 0.4, primary: 0.85 };

    const outcome = await optimizer.runWithEscalation(
      candidates,
      async (c) => ({ providerId: c.provider.id, output: "ok", selfReportedConfidence: confidenceById[c.provider.id] }),
      0.6,
      2
    );

    expect(outcome.escalations).toBe(2);
    expect(outcome.exhausted).toBe(false);
    expect(outcome.candidateTried.provider.id).toBe("primary");
    expect(outcome.attempts.length).toBe(3);
  });

  it("marks the run exhausted when maxEscalations is reached without clearing the bar", async () => {
    const optimizer = new CostOptimizer();
    const candidates = [candidate("cheapest", "cheapest"), candidate("secondary", "secondary"), candidate("primary", "primary")];

    const outcome = await optimizer.runWithEscalation(
      candidates,
      async (c) => ({ providerId: c.provider.id, output: "ok", selfReportedConfidence: 0.1 }),
      0.6,
      1
    );

    expect(outcome.exhausted).toBe(true);
    expect(outcome.escalations).toBe(1);
    expect(outcome.attempts.length).toBe(2);
  });

  it("throws when there are zero eligible candidates", async () => {
    const optimizer = new CostOptimizer();
    await expect(optimizer.runWithEscalation([], async () => ({ providerId: "x", output: "x" }), 0.6, 2)).rejects.toThrow();
  });
});
