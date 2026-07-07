import type { EvidenceItem, EvidenceLedger, SupportStrength } from "../core/evidence.js";
import type { EvidencePolicyConfig } from "../core/policy.js";

const STRENGTH_RANK: Record<SupportStrength, number> = { unsupported: 0, partial: 1, direct: 2 };

export interface EvidencePolicyCheck {
  compliant: boolean;
  violations: string[];
}

/**
 * Owns the claim → source ledger for a task (Evidence Policy / Citation
 * Policy enforcement point, brief principle #8: "every factual claim must
 * have an evidence path"). Pure bookkeeping + policy evaluation — gathering
 * evidence is ResearchEngine's job, judging overall consistency is
 * VerificationEngine's job.
 */
export class EvidenceManager {
  private readonly ledgers = new Map<string, EvidenceLedger>();

  getOrCreate(taskId: string): EvidenceLedger {
    let ledger = this.ledgers.get(taskId);
    if (!ledger) {
      ledger = { taskId, items: [] };
      this.ledgers.set(taskId, ledger);
    }
    return ledger;
  }

  add(taskId: string, items: EvidenceItem[]): EvidenceLedger {
    const ledger = this.getOrCreate(taskId);
    ledger.items.push(...items);
    return ledger;
  }

  evaluate(ledger: EvidenceLedger, policy: EvidencePolicyConfig): EvidencePolicyCheck {
    const violations: string[] = [];
    const minRank = STRENGTH_RANK[policy.minSupportStrength];

    if (policy.requireSourceForEveryClaim) {
      const missingSource = ledger.items.filter((item) => !item.source || item.source.trim().length === 0);
      if (missingSource.length > 0) {
        violations.push(`${missingSource.length} claim(s) have no recorded source`);
      }
    }

    const belowBar = ledger.items.filter((item) => STRENGTH_RANK[item.supportStrength] < minRank);
    if (belowBar.length > 0) {
      violations.push(`${belowBar.length} claim(s) fall below the required "${policy.minSupportStrength}" support strength`);
    }

    return { compliant: violations.length === 0, violations };
  }
}
