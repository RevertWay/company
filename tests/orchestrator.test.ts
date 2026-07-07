import { describe, it, expect } from "vitest";
import { createOrchestrator } from "../src/orchestrator.js";

describe("Orchestrator end-to-end (default config, mock providers)", () => {
  it("runs a low-stakes writing task straight through to a publish decision", async () => {
    const orchestrator = createOrchestrator();
    const run = await orchestrator.run({ id: "e2e-1", text: "Write a short, cheerful paragraph about starting a new garden." });

    expect(run.plan.stages).toContain("execution");
    expect(run.plan.stages).toContain("confidence_scoring");
    expect(run.finalOutput).toBeTruthy();
    expect(run.confidence).toBeDefined();
    expect(typeof run.published).toBe("boolean");
  });

  it("routes a research task through the research stage and records evidence-backed verification", async () => {
    const orchestrator = createOrchestrator();
    const run = await orchestrator.run({ id: "e2e-2", text: "Research recent findings on 42% improvement in battery efficiency in 2024." });

    expect(run.plan.stages).toContain("research");
    expect(run.plan.stages).toContain("verification");
  });

  it("never auto-publishes a security task, even if the model reports high confidence", async () => {
    const orchestrator = createOrchestrator();
    const run = await orchestrator.run({ id: "e2e-3", text: "Review this authentication service for security vulnerabilities before we ship." });

    expect(run.published).toBe(false);
    expect(run.requiresHumanAction).toBe(true);
    expect(run.plan.stages).toContain("independent_critique");
  });

  it("routes restricted-privacy content to a local provider only", async () => {
    const orchestrator = createOrchestrator();
    const run = await orchestrator.run({ id: "e2e-4", text: "Draft a note that includes my bank account number for the file." });

    const executionStage = run.stageResults.find((s) => s.stage === "execution");
    expect(executionStage?.providerId).toBe("local-reasoner");
  });

  it("keeps humanization off by default even for public-facing writing, since authorship wasn't flagged", async () => {
    const orchestrator = createOrchestrator();
    const run = await orchestrator.run({ id: "e2e-5", text: "Write a short marketing blurb for a new coffee shop." });

    const humanizationStage = run.stageResults.find((s) => s.stage === "humanization");
    expect(humanizationStage?.metadata?.applied).toBe(false);
  });

  it("applies humanization when the task is explicitly flagged as user-authored", async () => {
    const orchestrator = createOrchestrator();
    const run = await orchestrator.run({
      id: "e2e-6",
      text: "Write a short marketing blurb for a new coffee shop.",
      context: { userAuthoredOrEdited: true }
    });

    const humanizationStage = run.stageResults.find((s) => s.stage === "humanization");
    expect(humanizationStage?.metadata?.applied).toBe(true);
  });
});
