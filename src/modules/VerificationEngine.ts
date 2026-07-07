import type { EvidenceLedger, SupportStrength } from "../core/evidence.js";
import type { EvidencePolicyConfig } from "../core/policy.js";

const STRENGTH_RANK: Record<SupportStrength, number> = { unsupported: 0, partial: 1, direct: 2 };

export interface VerificationResult {
  evidenceConsistency: number; // 0..1
  issues: string[];
}

/**
 * Cross-checks the accumulated evidence ledger against the Evidence Policy
 * and reduces it to a single consistency score the Confidence Scoring Engine
 * can consume. Does not gather evidence (ResearchEngine) or store it
 * (EvidenceManager) — only judges it.
 */
export class VerificationEngine {
  verify(ledger: EvidenceLedger, policy: EvidencePolicyConfig, claimsExpected: boolean): VerificationResult {
    const issues: string[] = [];

    if (claimsExpected && ledger.items.length === 0) {
      issues.push("task makes checkable claims but no evidence was gathered");
      return { evidenceConsistency: 0, issues };
    }

    if (ledger.items.length === 0) {
      return { evidenceConsistency: 1, issues };
    }

    const minRank = STRENGTH_RANK[policy.minSupportStrength];
    const passing = ledger.items.filter((item) => STRENGTH_RANK[item.supportStrength] >= minRank);
    const consistency = passing.length / ledger.items.length;

    if (consistency < 1) {
      issues.push(`${ledger.items.length - passing.length}/${ledger.items.length} evidence item(s) below the required support strength`);
    }

    const missingSource = ledger.items.filter((item) => !item.source || item.source.trim().length === 0);
    if (policy.requireSourceForEveryClaim && missingSource.length > 0) {
      issues.push(`${missingSource.length} claim(s) missing a source`);
    }

    return { evidenceConsistency: consistency, issues };
  }
}
