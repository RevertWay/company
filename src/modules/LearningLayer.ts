import type { Capability } from "../core/capabilities.js";
import type { RoutingTier } from "../core/routing.js";
import { MemoryLayer } from "./MemoryLayer.js";

const MIN_SAMPLES = 5;
const THRESHOLD_FLOOR = 0.5;
const THRESHOLD_CEILING = 0.95;

/**
 * Turns measured outcomes into a small, bounded adjustment to the confidence
 * threshold a tier must clear next time (brief principle #10: "continuously
 * improve as better models become available"). Deliberately simple — a
 * frequency-based nudge, not a bandit or Bayesian model — because a fake
 * sophisticated learning algorithm running on a handful of mock-provider
 * samples would be dishonest about what this reference implementation
 * actually validates. Replace this class, not its interface, when real
 * outcome volume justifies a proper online-learning method.
 */
export class LearningLayer {
  constructor(private readonly memory: MemoryLayer) {}

  async suggestThreshold(capability: Capability, tier: RoutingTier, baseThreshold: number): Promise<number> {
    const history = await this.memory.history({ capability, tier });
    if (history.length < MIN_SAMPLES) return baseThreshold;

    const successes = history.filter((r) => r.outcome === "success").length;
    const successRate = successes / history.length;

    let adjusted = baseThreshold;
    if (successRate > 0.9) adjusted = baseThreshold - 0.05;
    else if (successRate < 0.6) adjusted = baseThreshold + 0.1;

    return Math.min(THRESHOLD_CEILING, Math.max(THRESHOLD_FLOOR, adjusted));
  }
}
