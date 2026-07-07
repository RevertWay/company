import type { CapabilityRegistry } from "../core/registry.js";
import type { ProviderConfig } from "./schema.js";

export class ConfigConsistencyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigConsistencyError";
  }
}

/**
 * Cross-checks the capability registry against the provider roster at load
 * time. Without this, a typo'd provider id in capability-registry.json only
 * surfaces the first time some task actually routes to that capability —
 * possibly long after the config change that introduced it. Config
 * consistency should fail fast at startup, not lazily at request time.
 */
export function validateProviderReferences(capabilityRegistry: CapabilityRegistry, providers: ProviderConfig[]): void {
  const knownIds = new Set(providers.map((p) => p.id));
  const problems: string[] = [];

  for (const role of capabilityRegistry.roles) {
    for (const tier of ["primary", "secondary", "cheapest"] as const) {
      for (const id of role[tier]) {
        if (!knownIds.has(id)) {
          problems.push(`capability "${role.capability}" (${tier}) references unknown provider id "${id}"`);
        }
      }
    }
  }

  if (problems.length > 0) {
    throw new ConfigConsistencyError(
      `capability-registry.json references provider ids that don't exist in providers.json:\n  - ${problems.join("\n  - ")}`
    );
  }
}
