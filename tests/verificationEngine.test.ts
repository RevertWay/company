import { describe, it, expect } from "vitest";
import { VerificationEngine } from "../src/modules/VerificationEngine.js";
import type { EvidencePolicyConfig } from "../src/core/policy.js";
import type { EvidenceLedger } from "../src/core/evidence.js";

const policy: EvidencePolicyConfig = { minSupportStrength: "partial", requireSourceForEveryClaim: true };

function ledger(items: EvidenceLedger["items"]): EvidenceLedger {
  return { taskId: "t1", items };
}

describe("VerificationEngine.verify", () => {
  const engine = new VerificationEngine();

  it("scores zero and flags missing evidence when claims were expected but none were gathered", () => {
    const result = engine.verify(ledger([]), policy, true);
    expect(result.evidenceConsistency).toBe(0);
    expect(result.issues[0]).toMatch(/no evidence was gathered/);
  });

  it("scores full consistency when no claims were expected and the ledger is empty", () => {
    const result = engine.verify(ledger([]), policy, false);
    expect(result.evidenceConsistency).toBe(1);
    expect(result.issues).toEqual([]);
  });

  it("scores 1.0 with no issues when every item clears the bar and has a source", () => {
    const result = engine.verify(
      ledger([
        { claim: "a", source: "src-a", retrievedAt: "now", supportStrength: "direct" },
        { claim: "b", source: "src-b", retrievedAt: "now", supportStrength: "partial" }
      ]),
      policy,
      true
    );
    expect(result.evidenceConsistency).toBe(1);
    expect(result.issues).toEqual([]);
  });

  it("reports a fractional consistency and an issue when some items fall below the bar", () => {
    const result = engine.verify(
      ledger([
        { claim: "a", source: "src-a", retrievedAt: "now", supportStrength: "direct" },
        { claim: "b", source: "src-b", retrievedAt: "now", supportStrength: "unsupported" }
      ]),
      policy,
      true
    );
    expect(result.evidenceConsistency).toBe(0.5);
    expect(result.issues[0]).toMatch(/1\/2 evidence item\(s\)/);
  });

  it("flags claims missing a source separately from support-strength issues", () => {
    const result = engine.verify(ledger([{ claim: "a", source: "", retrievedAt: "now", supportStrength: "direct" }]), policy, true);
    expect(result.issues.some((i) => i.includes("missing a source"))).toBe(true);
  });
});
