import { describe, it, expect } from "vitest";
import * as aios from "../src/index.js";

/**
 * Guards the intended public surface: if a rename or a refactor silently
 * drops one of these from the barrel export, this test — not a downstream
 * consumer — should be the one that notices.
 */
describe("public API surface (src/index.ts)", () => {
  it("exports the orchestrator entry points", () => {
    expect(aios.createOrchestrator).toBeTypeOf("function");
    expect(aios.Orchestrator).toBeTypeOf("function");
  });

  it("exports config loading and validation", () => {
    expect(aios.loadConfig).toBeTypeOf("function");
    expect(aios.validateProviderReferences).toBeTypeOf("function");
    expect(aios.ConfigConsistencyError).toBeTypeOf("function");
  });

  it("exports every module class named in the architecture", () => {
    const expectedClasses = [
      "TaskAnalyzer",
      "RiskAnalyzer",
      "PrivacyManager",
      "CapabilityRouter",
      "CostOptimizer",
      "ExecutionEngine",
      "PlanningEngine",
      "ResearchEngine",
      "EvidenceManager",
      "VerificationEngine",
      "IndependentCritic",
      "HumanizationEngine",
      "QualityAssuranceLayer",
      "PublishingLayer",
      "ConfidenceScoringEngine",
      "MemoryLayer",
      "LearningLayer"
    ] as const;

    for (const name of expectedClasses) {
      expect(aios[name as keyof typeof aios], `expected aios.${name} to be exported`).toBeTypeOf("function");
    }
  });

  it("exports provider building blocks", () => {
    expect(aios.buildProviderRegistry).toBeTypeOf("function");
    expect(aios.ProviderRegistry).toBeTypeOf("function");
    expect(aios.MockProvider).toBeTypeOf("function");
    expect(aios.HttpJsonProvider).toBeTypeOf("function");
  });

  it("exports the pluggable memory stores", () => {
    expect(aios.InMemoryStore).toBeTypeOf("function");
    expect(aios.FileBackedStore).toBeTypeOf("function");
  });
});
