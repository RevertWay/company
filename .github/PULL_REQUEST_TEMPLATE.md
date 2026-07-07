## What this changes and why

<!-- Focus on why, not what — the diff already shows what changed. -->

## Type of change

- [ ] Bug fix
- [ ] New capability / provider (config-only — no `src/modules` change)
- [ ] New module or module behavior change
- [ ] Documentation
- [ ] Tooling / CI / packaging

## Safety-relevant?

- [ ] This PR touches `RiskAnalyzer`, `PublishingLayer`,
      `HumanizationEngine`'s policy gate, or `IndependentCritic`'s
      cross-vendor enforcement.

If checked, describe the specific gate and confirm it still holds:

<!-- e.g. "requiresHumanReview still forces published=false regardless of
     confidence.level — covered by tests/publishingLayer.test.ts" -->

## Checklist

- [ ] `pnpm typecheck` passes
- [ ] `pnpm test` passes
- [ ] `pnpm build` passes, and (if this touches `src/config` or
      `loadConfig.ts`) I ran the compiled `dist/` output at least once, not
      just the type check
- [ ] New/changed modules have direct unit tests, not just coverage via the
      orchestrator end-to-end tests
- [ ] No vendor name was added anywhere outside `src/config/providers.json`
- [ ] `CHANGELOG.md` updated if this is user-facing
