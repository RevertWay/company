import type { Provider, ProviderCostProfile, ProviderRequest, ProviderResult } from "../../core/provider.js";
import type { Capability } from "../../core/capabilities.js";

export interface MockProviderOptions {
  id: string;
  vendorFamily: string;
  capabilities: Capability[];
  costProfile: ProviderCostProfile;
  privacySafe?: boolean;
  /** Base confidence this mock provider reports, before per-request adjustment. Deterministic on purpose. */
  baseConfidence?: number;
  /** Predicate that forces a low-confidence / failure response — used by tests to exercise escalation. */
  strugglesWith?: (request: ProviderRequest) => boolean;
}

/**
 * Deterministic stand-in for a real model/tool. Ships in this repo so the
 * pipeline is runnable and testable without any API keys or network access.
 * A production deployment replaces registry entries with HttpJsonProvider (or
 * another real adapter) via config only — this class never needs to change.
 */
export class MockProvider implements Provider {
  readonly id: string;
  readonly vendorFamily: string;
  readonly capabilities: Capability[];
  readonly costProfile: ProviderCostProfile;
  readonly privacySafe: boolean;
  private readonly baseConfidence: number;
  private readonly strugglesWith?: (request: ProviderRequest) => boolean;

  constructor(options: MockProviderOptions) {
    this.id = options.id;
    this.vendorFamily = options.vendorFamily;
    this.capabilities = options.capabilities;
    this.costProfile = options.costProfile;
    this.privacySafe = options.privacySafe ?? false;
    this.baseConfidence = options.baseConfidence ?? 0.75;
    this.strugglesWith = options.strugglesWith;
  }

  async invoke(request: ProviderRequest): Promise<ProviderResult> {
    const struggling = this.strugglesWith?.(request) ?? false;
    const confidence = struggling ? Math.min(this.baseConfidence, 0.4) : this.baseConfidence;

    const evidenceNote = request.evidence?.length
      ? ` Grounded in ${request.evidence.length} evidence item(s).`
      : "";

    const output =
      `[${this.id}/${request.capability}] ${request.instructions}` +
      ` — response to: "${request.task.text}".${evidenceNote}` +
      (struggling ? " (low confidence: task exceeds this provider's reliable range)" : "");

    return {
      providerId: this.id,
      output,
      selfReportedConfidence: confidence,
      metadata: { struggling }
    };
  }
}
