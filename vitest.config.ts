import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/**/*.ts"],
      exclude: [
        // Pure type/interface declarations — zero runtime statements to cover.
        "src/core/confidence.ts",
        "src/core/evidence.ts",
        "src/core/memory.ts",
        "src/core/plan.ts",
        "src/core/policy.ts",
        "src/core/provider.ts",
        "src/core/registry.ts",
        "src/core/risk.ts",
        "src/core/routing.ts",
        "src/core/task.ts"
      ]
    }
  }
});
