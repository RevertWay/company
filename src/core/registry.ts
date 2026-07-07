import type { Capability } from "./capabilities.js";

/**
 * One row of the capability registry: which providers can fill a given
 * capability, in priority order per tier. This is the ONLY place vendor
 * identity enters the system, and it lives in data (JSON config), not code.
 */
export interface CapabilityRoleEntry {
  capability: Capability;
  primary: string[];
  secondary: string[];
  cheapest: string[];
}

export interface CapabilityRegistry {
  roles: CapabilityRoleEntry[];
}
