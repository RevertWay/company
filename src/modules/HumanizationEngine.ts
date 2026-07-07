import { Capabilities } from "../core/capabilities.js";
import type { TaskInput } from "../core/task.js";
import type { PrivacyLevel } from "../core/risk.js";
import type { PolicyConfig } from "../core/policy.js";
import { ExecutionEngine, type CapabilityRunResult } from "./ExecutionEngine.js";

export interface HumanizationResult {
  applied: boolean;
  output: string;
  reason: string;
  run?: CapabilityRunResult;
}

/**
 * Enforces the Humanization Policy (brief principle #9). This is a policy
 * gate, not a stylistic default: humanizing is only appropriate for content
 * the user substantively authored or edited, and never where the receiving
 * context requires disclosure of AI involvement. Eligibility is read from
 * `task.context` rather than inferred from the task category — the category
 * "writing" tells you nothing about who actually wrote the draft.
 */
export class HumanizationEngine {
  constructor(private readonly executionEngine: ExecutionEngine) {}

  async apply(params: {
    task: TaskInput;
    output: string;
    privacyLevel: PrivacyLevel;
    policy: PolicyConfig;
    confidenceThreshold: number;
  }): Promise<HumanizationResult> {
    const policy = params.policy.humanization;
    const context = params.task.context ?? {};
    const userAuthoredOrEdited = context.userAuthoredOrEdited === true;
    const disallowedContext = typeof context.disallowedContext === "string" ? context.disallowedContext : undefined;

    if (!policy.enabled) {
      return { applied: false, output: params.output, reason: "humanization policy disabled" };
    }
    if (disallowedContext && policy.disallowedContexts.includes(disallowedContext)) {
      return { applied: false, output: params.output, reason: `disallowed context: "${disallowedContext}" requires disclosed AI authorship` };
    }
    if (!userAuthoredOrEdited) {
      return {
        applied: false,
        output: params.output,
        reason: "not eligible: task.context.userAuthoredOrEdited was not set to true — defaulting to no humanization to avoid disguising AI authorship"
      };
    }

    const run = await this.executionEngine.run({
      capability: Capabilities.Humanize,
      task: params.task,
      instructions: `Smooth the tone of the following user-authored draft without changing its meaning or adding claims:\n\n${params.output}`,
      privacyLevel: params.privacyLevel,
      policy: params.policy,
      confidenceThreshold: params.confidenceThreshold
    });

    return { applied: true, output: run.outcome.result.output, reason: "eligible: user-authored/edited content, no disallowed context", run };
  }
}
