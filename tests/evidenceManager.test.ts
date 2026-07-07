import { describe, it, expect } from "vitest";
import { EvidenceManager } from "../src/modules/EvidenceManager.js";
import type { EvidencePolicyConfig } from "../src/core/policy.js";

const policy: EvidencePolicyConfig = { minSupportStrength: "partial", requireSourceForEveryClaim: true };

describe("EvidenceManager", () => {
  it("creates one ledger per task id and accumulates items across calls", () => {
    const manager = new EvidenceManager();
    manager.add("t1", [{ claim: "a", source: "src-a", retrievedAt: "now", supportStrength: "direct" }]);
    manager.add("t1", [{ claim: "b", source: "src-b", retrievedAt: "now", supportStrength: "partial" }]);
    const ledger = manager.getOrCreate("t1");
    expect(ledger.items.length).toBe(2);
  });

  it("evaluates compliant when every item has a source and clears the minimum support strength", () => {
    const manager = new EvidenceManager();
    const ledger = manager.add("t2", [
      { claim: "a", source: "src-a", retrievedAt: "now", supportStrength: "direct" },
      { claim: "b", source: "src-b", retrievedAt: "now", supportStrength: "partial" }
    ]);
    const result = manager.evaluate(ledger, policy);
    expect(result.compliant).toBe(true);
    expect(result.violations).toEqual([]);
  });

  it("flags claims missing a source", () => {
    const manager = new EvidenceManager();
    const ledger = manager.add("t3", [{ claim: "a", source: "", retrievedAt: "now", supportStrength: "direct" }]);
    const result = manager.evaluate(ledger, policy);
    expect(result.compliant).toBe(false);
    expect(result.violations[0]).toMatch(/no recorded source/);
  });

  it("flags claims below the required support strength", () => {
    const manager = new EvidenceManager();
    const ledger = manager.add("t4", [{ claim: "a", source: "src-a", retrievedAt: "now", supportStrength: "unsupported" }]);
    const result = manager.evaluate(ledger, policy);
    expect(result.compliant).toBe(false);
    expect(result.violations[0]).toMatch(/support strength/);
  });
});
