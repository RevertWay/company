import { createOrchestrator } from "../src/orchestrator.js";
import { printRun } from "./_print.js";

/**
 * A research/fact-checking task: needs internet + citations, so the plan
 * turns on the research and verification stages that a low-stakes writing
 * task would skip entirely.
 */
async function main() {
  const orchestrator = createOrchestrator();
  const run = await orchestrator.run({
    id: "example-research-1",
    text: "Research whether remote work adoption is still rising in 2025, and cite your sources."
  });
  printRun("Research task", run);
}

main();
