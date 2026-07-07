import { createOrchestrator } from "../src/orchestrator.js";
import { printRun } from "./_print.js";

/**
 * An ordinary debugging task: medium stakes, reversible, no independent
 * review or research required — the plan should be short and the cheapest
 * capable provider should win without escalation.
 */
async function main() {
  const orchestrator = createOrchestrator();
  const run = await orchestrator.run({
    id: "example-coding-1",
    text: "Help me debug why this function throws a null pointer stack trace on the second call."
  });
  printRun("Coding task", run);
}

main();
