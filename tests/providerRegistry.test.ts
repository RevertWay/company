import { describe, it, expect } from "vitest";
import { buildProviderRegistry, ProviderRegistry } from "../src/providers/ProviderRegistry.js";
import { MockProvider } from "../src/providers/adapters/MockProvider.js";
import type { ProviderConfig } from "../src/config/schema.js";
import type { Provider } from "../src/core/provider.js";

const configs: ProviderConfig[] = [
  { id: "a", vendorFamily: "family-a", capabilities: ["writing.general"], costProfile: { relativeCost: 1, relativeLatency: 1 }, privacySafe: false, adapter: { type: "mock" } },
  { id: "b", vendorFamily: "family-b", capabilities: ["code.write", "writing.general"], costProfile: { relativeCost: 2, relativeLatency: 1 }, privacySafe: true, adapter: { type: "mock" } }
];

describe("buildProviderRegistry", () => {
  it("instantiates a MockProvider per config entry, preserving privacySafe and vendorFamily", () => {
    const registry = buildProviderRegistry(configs);
    const b = registry.requireById("b");
    expect(b.vendorFamily).toBe("family-b");
    expect(b.privacySafe).toBe(true);
  });

  it("lets a caller override a specific provider id without touching the others", () => {
    const stub: Provider = {
      id: "a",
      vendorFamily: "family-a",
      capabilities: ["writing.general"],
      costProfile: { relativeCost: 1, relativeLatency: 1 },
      privacySafe: false,
      invoke: async () => ({ providerId: "a", output: "stubbed" })
    };
    const registry = buildProviderRegistry(configs, { a: stub });
    expect(registry.requireById("a")).toBe(stub);
    expect(registry.requireById("b")).toBeInstanceOf(MockProvider);
  });

  it("filters getByCapability to only providers that declare it", () => {
    const registry = buildProviderRegistry(configs);
    const writers = registry.getByCapability("writing.general");
    expect(writers.map((p) => p.id).sort()).toEqual(["a", "b"]);
    expect(registry.getByCapability("code.write").map((p) => p.id)).toEqual(["b"]);
  });
});

describe("ProviderRegistry.requireById", () => {
  it("throws a descriptive error for an unknown provider id", () => {
    const registry = new ProviderRegistry();
    expect(() => registry.requireById("does-not-exist")).toThrow(/Unknown provider id/);
  });

  it("returns undefined (not a throw) from get() for an unknown id", () => {
    const registry = new ProviderRegistry();
    expect(registry.get("does-not-exist")).toBeUndefined();
  });
});

describe("buildProviderRegistry — http adapter", () => {
  it("instantiates an HttpJsonProvider for adapter.type 'http'", () => {
    const httpConfigs: ProviderConfig[] = [
      {
        id: "remote-a",
        vendorFamily: "family-r",
        capabilities: ["writing.general"],
        costProfile: { relativeCost: 1, relativeLatency: 1 },
        privacySafe: false,
        adapter: { type: "http", url: "https://example.com/generate", apiKeyEnvVar: "SOME_KEY" }
      }
    ];
    const registry = buildProviderRegistry(httpConfigs);
    const provider = registry.requireById("remote-a");
    expect(provider.id).toBe("remote-a");
    expect(provider.constructor.name).toBe("HttpJsonProvider");
  });
});
