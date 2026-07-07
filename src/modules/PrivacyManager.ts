import type { Provider } from "../core/provider.js";
import type { PrivacyLevel } from "../core/risk.js";
import type { PrivacyPolicyConfig } from "../core/policy.js";

export interface PrivacyFilterResult {
  allowed: Provider[];
  excluded: { providerId: string; reason: string }[];
}

/**
 * The privacy gate (§04/stage-2): runs before any capability/quality ranking,
 * because a higher-quality answer from an ineligible provider is not a
 * candidate at all. "restricted" data never leaves a local/on-device
 * provider; "sensitive" data may use any provider explicitly marked
 * privacySafe (local, or a contractually no-train vendor).
 */
export class PrivacyManager {
  filter(privacyLevel: PrivacyLevel, candidates: Provider[], policy: PrivacyPolicyConfig): PrivacyFilterResult {
    if (privacyLevel === "public" || privacyLevel === "internal") {
      return { allowed: candidates, excluded: [] };
    }

    if (privacyLevel === "restricted") {
      if (!policy.restrictedRequiresLocalOnly) {
        return { allowed: candidates, excluded: [] };
      }
      const allowed = candidates.filter((p) => p.vendorFamily === "local");
      const excluded = candidates
        .filter((p) => p.vendorFamily !== "local")
        .map((p) => ({ providerId: p.id, reason: "privacyLevel=restricted requires a local (on-device) provider" }));
      return { allowed, excluded };
    }

    // sensitive
    const allowed = candidates.filter((p) => p.privacySafe);
    const excluded = candidates
      .filter((p) => !p.privacySafe)
      .map((p) => ({ providerId: p.id, reason: "privacyLevel=sensitive requires a privacy-safe (no-train) provider" }));
    return { allowed, excluded };
  }
}
