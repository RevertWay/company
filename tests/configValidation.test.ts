import { describe, it, expect } from "vitest";
import { loadConfig } from "../src/config/loadConfig.js";
import { validateProviderReferences, ConfigConsistencyError } from "../src/config/validate.js";
import type { CapabilityRegistry } from "../src/core/registry.js";
import type { ProviderConfig } from "../src/config/schema.js";

describe("validateProviderReferences", () => {
  const providers: ProviderConfig[] = [
    { id: "known-a", vendorFamily: "family-a", capabilities: ["writing.general"], costProfile: { relativeCost: 1, relativeLatency: 1 }, privacySafe: false, adapter: { type: "mock" } }
  ];

  it("passes silently when every referenced id exists", () => {
    const registry: CapabilityRegistry = { roles: [{ capability: "writing.general", primary: ["known-a"], secondary: [], cheapest: [] }] };
    expect(() => validateProviderReferences(registry, providers)).not.toThrow();
  });

  it("throws a ConfigConsistencyError naming the exact capability, tier, and missing id", () => {
    const registry: CapabilityRegistry = { roles: [{ capability: "writing.general", primary: ["known-a"], secondary: ["typo-id"], cheapest: [] }] };
    expect(() => validateProviderReferences(registry, providers)).toThrow(ConfigConsistencyError);
    try {
      validateProviderReferences(registry, providers);
    } catch (err) {
      expect(String(err)).toContain("writing.general");
      expect(String(err)).toContain("secondary");
      expect(String(err)).toContain("typo-id");
    }
  });
});

describe("loadConfig", () => {
  it("loads the repo's real default config without throwing", () => {
    const config = loadConfig();
    expect(config.providers.length).toBeGreaterThan(0);
    expect(config.capabilityRegistry.roles.length).toBeGreaterThan(0);
  });
});
