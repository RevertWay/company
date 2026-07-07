import type { Provider, ProviderCostProfile, ProviderRequest, ProviderResult } from "../../core/provider.js";
import type { Capability } from "../../core/capabilities.js";

export interface HttpJsonProviderOptions {
  id: string;
  vendorFamily: string;
  capabilities: Capability[];
  costProfile: ProviderCostProfile;
  privacySafe?: boolean;
  url: string;
  apiKeyEnvVar?: string;
}

/**
 * Generic adapter for any REST-based model or tool: POSTs the request as JSON
 * and expects `{ output: string, confidence?: number }` back. This is the
 * proof that a new vendor enters the system through config (id, url,
 * apiKeyEnvVar) — never through a new code path or an if/else on vendor name.
 */
export class HttpJsonProvider implements Provider {
  readonly id: string;
  readonly vendorFamily: string;
  readonly capabilities: Capability[];
  readonly costProfile: ProviderCostProfile;
  readonly privacySafe: boolean;
  private readonly url: string;
  private readonly apiKeyEnvVar?: string;

  constructor(options: HttpJsonProviderOptions) {
    this.id = options.id;
    this.vendorFamily = options.vendorFamily;
    this.capabilities = options.capabilities;
    this.costProfile = options.costProfile;
    this.privacySafe = options.privacySafe ?? false;
    this.url = options.url;
    this.apiKeyEnvVar = options.apiKeyEnvVar;
  }

  async invoke(request: ProviderRequest): Promise<ProviderResult> {
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (this.apiKeyEnvVar) {
      const key = process.env[this.apiKeyEnvVar];
      if (key) headers.authorization = `Bearer ${key}`;
    }

    const response = await fetch(this.url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        capability: request.capability,
        instructions: request.instructions,
        task: request.task,
        evidence: request.evidence ?? []
      })
    });

    if (!response.ok) {
      throw new Error(`Provider ${this.id} responded ${response.status} ${response.statusText}`);
    }

    const body = (await response.json()) as { output: string; confidence?: number };
    return {
      providerId: this.id,
      output: body.output,
      selfReportedConfidence: body.confidence,
      metadata: { transport: "http" }
    };
  }
}
