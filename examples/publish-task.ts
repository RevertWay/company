import { createOrchestrator } from "../src/orchestrator.js";
import { printRun } from "./_print.js";

/**
 * A high-stakes, public-facing task: legal drafting is critical-stakes and
 * hard-to-reverse, so independent cross-vendor critique and mandatory human
 * sign-off apply regardless of how confident the drafting model is.
 */
async function main() {
  const orchestrator = createOrchestrator();
  const run = await orchestrator.run({
    id: "example-publish-1",
    text: "Draft a contract clause limiting our liability for late delivery, ready to publish in the client agreement."
  });
  printRun("High-stakes legal drafting task", run);
}

main();
