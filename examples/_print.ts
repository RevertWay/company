import type { PipelineRun } from "../src/core/plan.js";

export function printRun(title: string, run: PipelineRun): void {
  console.log(`\n=== ${title} ===`);
  console.log(`category-driven stages: ${run.plan.stages.join(" → ")}`);
  for (const s of run.stageResults) {
    const bits: string[] = [s.stage];
    if (s.providerId) bits.push(`provider=${s.providerId}`);
    if (s.metadata) bits.push(JSON.stringify(s.metadata));
    console.log("  · " + bits.join("  "));
  }
  console.log(`confidence: ${run.confidence?.level} (${run.confidence?.consequence})`);
  console.log(`rationale: ${run.confidence?.rationale.join(" | ")}`);
  console.log(`published: ${run.published}  requiresHumanAction: ${run.requiresHumanAction}${run.humanActionReason ? `  (${run.humanActionReason})` : ""}`);
  console.log(`final output: ${run.finalOutput}`);
}
