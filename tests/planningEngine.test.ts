import { describe, it, expect } from "vitest";
import { PlanningEngine } from "../src/modules/PlanningEngine.js";
import { TaskAnalyzer } from "../src/modules/TaskAnalyzer.js";
import { RiskAnalyzer } from "../src/modules/RiskAnalyzer.js";

const privacyPolicy = { restrictedRequiresLocalOnly: true, sensitivePatterns: [] };

describe("PlanningEngine.build", () => {
  const analyzer = new TaskAnalyzer();
  const riskAnalyzer = new RiskAnalyzer();
  const planner = new PlanningEngine();

  it("keeps a low-stakes debugging task's plan minimal: no research, no critique, no humanization", () => {
    const input = { id: "p1", text: "Help me debug this null pointer exception." };
    const analysis = analyzer.analyze(input);
    const risk = riskAnalyzer.assess(input, analysis, privacyPolicy);
    const plan = planner.build(analysis, risk);

    expect(plan.stages).not.toContain("research");
    expect(plan.stages).not.toContain("independent_critique");
    expect(plan.stages).not.toContain("humanization");
    expect(plan.stages[0]).toBe("task_analysis");
    expect(plan.stages.at(-1)).toBe("publish");
  });

  it("adds research and verification for a claim-bearing research task", () => {
    const input = { id: "p2", text: "Research whether 42% of users churn within a year, and cite your sources." };
    const analysis = analyzer.analyze(input);
    const risk = riskAnalyzer.assess(input, analysis, privacyPolicy);
    const plan = planner.build(analysis, risk);

    expect(plan.stages).toContain("research");
    expect(plan.stages).toContain("verification");
  });

  it("adds independent critique for a security task and humanization for public-facing writing", () => {
    const secInput = { id: "p3", text: "Review this service for security vulnerabilities." };
    const secAnalysis = analyzer.analyze(secInput);
    const secRisk = riskAnalyzer.assess(secInput, secAnalysis, privacyPolicy);
    const secPlan = planner.build(secAnalysis, secRisk);
    expect(secPlan.stages).toContain("independent_critique");

    const writingInput = { id: "p4", text: "Write a short marketing blurb for a bakery." };
    const writingAnalysis = analyzer.analyze(writingInput);
    const writingRisk = riskAnalyzer.assess(writingInput, writingAnalysis, privacyPolicy);
    const writingPlan = planner.build(writingAnalysis, writingRisk);
    expect(writingPlan.stages).toContain("humanization");
  });

  it("always ends with quality_audit, confidence_scoring, publish in that order", () => {
    const input = { id: "p5", text: "asdkj qweqwe zzz" };
    const analysis = analyzer.analyze(input);
    const risk = riskAnalyzer.assess(input, analysis, privacyPolicy);
    const plan = planner.build(analysis, risk);
    expect(plan.stages.slice(-3)).toEqual(["quality_audit", "confidence_scoring", "publish"]);
  });
});
