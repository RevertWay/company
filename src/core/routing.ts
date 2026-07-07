import type { Capability } from "./capabilities.js";
import type { Provider } from "./provider.js";

export type RoutingTier = "primary" | "secondary" | "cheapest";

export interface RoutingCandidate {
  provider: Provider;
  tier: RoutingTier;
}

export interface ExcludedProvider {
  providerId: string;
  reason: string;
}

/**
 * Result of the Capability Router for a single required capability.
 * `candidates` is ordered as the escalation ladder should walk it.
 */
export interface RoutingDecision {
  capability: Capability;
  candidates: RoutingCandidate[];
  excluded: ExcludedProvider[];
}
