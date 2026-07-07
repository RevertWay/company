import type { Provider } from "../core/provider.js";
import type { Capability } from "../core/capabilities.js";
import type { ProviderConfig } from "../config/schema.js";
import { MockProvider } from "./adapters/MockProvider.js";
import { HttpJsonProvider } from "./adapters/HttpJsonProvider.js";

/** Holds every instantiated provider and answers "who can do X" for the Capability Router. */
export class ProviderRegistry {
  private readonly byId = new Map<string, Provider>();

  register(provider: Provider): void {
    this.byId.set(provider.id, provider);
  }

  get(id: string): Provider | undefined {
    return this.byId.get(id);
  }

  requireById(id: string): Provider {
    const provider = this.byId.get(id);
    if (!provider) throw new Error(`Unknown provider id "${id}" referenced by capability registry`);
    return provider;
  }

  getAll(): Provider[] {
    return [...this.byId.values()];
  }

  getByCapability(capability: Capability): Provider[] {
    return this.getAll().filter((p) => p.capabilities.includes(capability));
  }
}

function instantiate(config: ProviderConfig): Provider {
  switch (config.adapter.type) {
    case "mock":
      return new MockProvider({
        id: config.id,
        vendorFamily: config.vendorFamily,
        capabilities: config.capabilities,
        costProfile: config.costProfile,
        privacySafe: config.privacySafe
      });
    case "http":
      return new HttpJsonProvider({
        id: config.id,
        vendorFamily: config.vendorFamily,
        capabilities: config.capabilities,
        costProfile: config.costProfile,
        privacySafe: config.privacySafe,
        url: config.adapter.url,
        apiKeyEnvVar: config.adapter.apiKeyEnvVar
      });
  }
}

/**
 * Builds a registry straight from config. `overrides` lets callers (tests,
 * or a host app wiring in a real vendor SDK) substitute a hand-built Provider
 * for any id without touching this factory.
 */
export function buildProviderRegistry(
  providerConfigs: ProviderConfig[],
  overrides: Record<string, Provider> = {}
): ProviderRegistry {
  const registry = new ProviderRegistry();
  for (const config of providerConfigs) {
    registry.register(overrides[config.id] ?? instantiate(config));
  }
  return registry;
}
