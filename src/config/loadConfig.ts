import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { CapabilityRegistry } from "../core/registry.js";
import type { PolicyConfig } from "../core/policy.js";
import {
  capabilityRegistrySchema,
  policyConfigSchema,
  providersConfigSchema,
  type ProviderConfig
} from "./schema.js";
import { validateProviderReferences } from "./validate.js";

const here = dirname(fileURLToPath(import.meta.url));

export interface ConfigPaths {
  capabilityRegistryPath?: string;
  policiesPath?: string;
  providersPath?: string;
}

export interface LoadedConfig {
  capabilityRegistry: CapabilityRegistry;
  policies: PolicyConfig;
  providers: ProviderConfig[];
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf-8"));
}

/**
 * Loads and validates the three data files that define the whole system's
 * behaviour: which providers exist, which capability each fills at which
 * tier, and what every policy allows. Swapping models, adding a vendor, or
 * tightening a policy is a change to these files only — never to the modules
 * in src/modules.
 */
export function loadConfig(paths: ConfigPaths = {}): LoadedConfig {
  const capabilityRegistryRaw = readJson(
    paths.capabilityRegistryPath ?? join(here, "capability-registry.json")
  );
  const policiesRaw = readJson(paths.policiesPath ?? join(here, "policies.json"));
  const providersRaw = readJson(paths.providersPath ?? join(here, "providers.json"));

  const capabilityRegistry = capabilityRegistrySchema.parse(capabilityRegistryRaw);
  const policies = policyConfigSchema.parse(policiesRaw);
  const providers = providersConfigSchema.parse(providersRaw);

  validateProviderReferences(capabilityRegistry, providers);

  return { capabilityRegistry, policies, providers };
}
