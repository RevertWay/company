import { describe, it, expect } from "vitest";
import { ConfidenceScoringEngine } from "../src/modules/ConfidenceScoringEngine.js";

describe("ConfidenceScoringEngine", () => {
  const engine = new ConfidenceScoringEngine();

  it("scores HIGH and auto_publish when everything is consistent and review passed", () => {
    const score = engine.score({ providerSelfConfidence: 0.9, evidenceConsistency: 1, independentReviewPassed: true });
    expect(score.level).toBe("HIGH");
    expect(score.consequence).toBe("auto_publish");
  });

  it("scores LOW and require_human_review when independent review failed, even with high provider confidence", () => {
    const score = engine.score({ providerSelfConfidence: 0.95, evidenceConsistency: 1, independentReviewPassed: false });
    expect(score.level).toBe("LOW");
    expect(score.consequence).toBe("require_human_review");
  });

  it("scores LOW when evidence is incomplete regardless of provider confidence", () => {
    const score = engine.score({ providerSelfConfidence: 0.9, evidenceConsistency: 0.2 });
    expect(score.level).toBe("LOW");
  });

  it("scores MEDIUM and flags for review at moderate confidence with no review requirement", () => {
    const score = engine.score({ providerSelfConfidence: 0.65 });
    expect(score.level).toBe("MEDIUM");
    expect(score.consequence).toBe("flag_for_review");
  });

  it("treats a missing self-reported confidence as neutral (0.7), not as failure", () => {
    const score = engine.score({});
    expect(score.rationale.some((r) => r.includes("assumed neutral"))).toBe(true);
  });
});
