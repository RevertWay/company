import type { Capability } from "../core/capabilities.js";
import type { CapabilityRegistry } from "../core/registry.js";
import type { RoutingDecision, RoutingCandidate, RoutingTier } from "../core/routing.js";
import type { PrivacyLevel } from "../core/risk.js";
import type { PolicyConfig } from "../core/policy.js";
import type { Provider } from "../core/provider.js";
import type { ProviderRegistry } from "../providers/ProviderRegistry.js";
import { PrivacyManager } from "./PrivacyManager.js";

const TIER_ORDER_BY_START: Record<PolicyConfig["cost"]["startTier"], RoutingTier[]> = {
  cheapest: ["cheapest", "secondary", "primary"],
  secondary: ["secondary", "primary", "cheapest"],
  primary: ["primary", "secondary", "cheapest"]
};

/**
 * Resolves "who can do this" purely from the capability registry (data) plus
 * the current privacy gate — it never contains a vendor name or an if/else on
 * a specific model. Swapping every provider behind a capability is a config
 * edit; this class does not change.
 */
export class CapabilityRouter {
  constructor(
    private readonly providerRegistry: ProviderRegistry,
    private readonly capabilityRegistry: CapabilityRegistry,
    private readonly privacyManager: PrivacyManager = new PrivacyManager()
  ) {}

  route(capability: Capability, privacyLevel: PrivacyLevel, policy: PolicyConfig): RoutingDecision {
    const roleEntry = this.capabilityRegistry.roles.find((r) => r.capability === capability);
    if (!roleEntry) {
      throw new Error(
        `Capability registry has no entry for "${capability}". Add one to config/capability-registry.json — do not special-case this in code.`
      );
    }

    const seen = new Set<string>();
    const byTier: Record<RoutingTier, Provider[]> = { primary: [], secondary: [], cheapest: [] };
    for (const tier of ["primary", "secondary", "cheapest"] as const) {
      for (const id of roleEntry[tier]) {
        if (seen.has(id)) continue;
        seen.add(id);
        byTier[tier].push(this.providerRegistry.requireById(id));
      }
    }

    const allCandidates = [...byTier.primary, ...byTier.secondary, ...byTier.cheapest];
    const { allowed, excluded } = this.privacyManager.filter(privacyLevel, allCandidates, policy.privacy);
    const allowedIds = new Set(allowed.map((p) => p.id));

    const tierOrder = TIER_ORDER_BY_START[policy.cost.startTier];
    const candidates: RoutingCandidate[] = [];
    for (const tier of tierOrder) {
      for (const provider of byTier[tier]) {
        if (allowedIds.has(provider.id)) candidates.push({ provider, tier });
      }
    }

    return { capability, candidates, excluded };
  }
}
