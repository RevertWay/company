// tsc only emits compiled JS/d.ts — it never copies the JSON config files
// loadConfig.ts reads via fs at runtime. Without this step, `dist/` type-checks
// fine but throws ENOENT the moment anything actually loads config from it.
import { cpSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(projectRoot, "src", "config");
const dest = join(projectRoot, "dist", "config");

mkdirSync(dest, { recursive: true });
for (const file of ["capability-registry.json", "policies.json", "providers.json"]) {
  cpSync(join(src, file), join(dest, file));
}

console.log(`copied config assets → ${dest}`);
