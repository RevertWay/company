import { describe, it, expect } from "vitest";
import { MemoryLayer } from "../src/modules/MemoryLayer.js";
import { LearningLayer } from "../src/modules/LearningLayer.js";
import { InMemoryStore } from "../src/modules/stores/InMemoryStore.js";
import type { RoutingCandidate } from "../src/core/routing.js";
import type { Provider } from "../src/core/provider.js";
import type { RunOutcome } from "../src/core/memory.js";

function candidate(id: string, tier: RoutingCandidate["tier"] = "cheapest"): RoutingCandidate {
  const provider: Provider = {
    id,
    vendorFamily: "family-x",
    capabilities: ["reasoning.balanced"],
    costProfile: { relativeCost: 1, relativeLatency: 1 },
    privacySafe: false,
    invoke: async () => ({ providerId: id, output: "x" })
  };
  return { provider, tier };
}

async function seed(memory: MemoryLayer, count: number, outcome: RunOutcome) {
  for (let i = 0; i < count; i++) {
    await memory.recordCapabilityRun({
      taskId: `t${i}`,
      category: "general",
      capability: "reasoning.balanced",
      candidate: candidate("local-a"),
      escalations: 0,
      confidenceLevel: "HIGH",
      outcome
    });
  }
}

describe("MemoryLayer", () => {
  it("records and filters history by capability, tier, and provider id", async () => {
    const memory = new MemoryLayer(new InMemoryStore());
    await memory.recordCapabilityRun({
      taskId: "t1",
      category: "programming",
      capability: "code.write",
      candidate: candidate("local-coder", "cheapest"),
      escalations: 0,
      confidenceLevel: "HIGH",
      outcome: "success"
    });
    await memory.recordCapabilityRun({
      taskId: "t2",
      category: "writing",
      capability: "writing.general",
      candidate: candidate("reasoner-a", "primary"),
      escalations: 1,
      confidenceLevel: "MEDIUM",
      outcome: "human_required"
    });

    expect((await memory.history()).length).toBe(2);
    expect((await memory.history({ capability: "code.write" })).length).toBe(1);
    expect((await memory.history({ tier: "primary" })).length).toBe(1);
    expect((await memory.history({ providerId: "local-coder" })).length).toBe(1);
  });
});

describe("LearningLayer", () => {
  it("leaves the threshold unchanged below the minimum sample size", async () => {
    const memory = new MemoryLayer(new InMemoryStore());
    const learning = new LearningLayer(memory);
    await seed(memory, 3, "success"); // below MIN_SAMPLES (5)

    const adjusted = await learning.suggestThreshold("reasoning.balanced", "cheapest", 0.7);
    expect(adjusted).toBe(0.7);
  });

  it("lowers the threshold when the measured success rate is high", async () => {
    const memory = new MemoryLayer(new InMemoryStore());
    const learning = new LearningLayer(memory);
    await seed(memory, 10, "success");

    const adjusted = await learning.suggestThreshold("reasoning.balanced", "cheapest", 0.7);
    expect(adjusted).toBeLessThan(0.7);
  });

  it("raises the threshold when the measured success rate is low", async () => {
    const memory = new MemoryLayer(new InMemoryStore());
    const learning = new LearningLayer(memory);
    await seed(memory, 10, "escalated_exhausted");

    const adjusted = await learning.suggestThreshold("reasoning.balanced", "cheapest", 0.7);
    expect(adjusted).toBeGreaterThan(0.7);
  });

  it("never suggests a threshold outside the [0.5, 0.95] bounds", async () => {
    const memory = new MemoryLayer(new InMemoryStore());
    const learning = new LearningLayer(memory);
    await seed(memory, 20, "success");
    const low = await learning.suggestThreshold("reasoning.balanced", "cheapest", 0.52);
    expect(low).toBeGreaterThanOrEqual(0.5);

    await seed(memory, 20, "escalated_exhausted");
    const high = await learning.suggestThreshold("reasoning.balanced", "cheapest", 0.92);
    expect(high).toBeLessThanOrEqual(0.95);
  });
});
