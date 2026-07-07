# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] — 2026-07-07

Initial release candidate.

### Added

- Core orchestration pipeline: Task Analyzer → Risk Analyzer → Planning
  Engine → Capability Router/Privacy Manager → Execution Engine/Cost
  Optimizer (escalation ladder) → conditional Research/Independent
  Critique/Verification/Humanization → Quality Assurance Layer → Confidence
  Scoring Engine → Publishing Layer.
- Vendor-agnostic capability model: `Capability` strings, a JSON capability
  registry, and a `Provider` interface with `MockProvider` (deterministic,
  no network) and `HttpJsonProvider` (generic REST adapter) implementations.
- Eight configurable policies (humanization, evidence, citation, internet,
  privacy, academic, security, cost), zod-validated at load time.
- Config consistency validation: `loadConfig()` now fails fast if
  `capability-registry.json` references a provider id that doesn't exist in
  `providers.json`, instead of surfacing the error lazily at first use.
- Pluggable Memory Layer (`InMemoryStore`, `FileBackedStore`) and a bounded
  frequency-based Learning Layer that nudges per-capability confidence
  thresholds from measured outcomes.
- Three runnable example pipelines (`pnpm example:research|coding|publish`)
  covering a low-stakes task, a research/citation task, and a
  critical-stakes task requiring mandatory human sign-off.
- `ARCHITECTURE.md`, `ROADMAP.md`, and `INTEGRATION_PLAN_REVERTWAY.md`
  documenting the design, phased build-out, and a concrete (not-yet-executed)
  plan for consuming this package from another project.
- 85 tests across 19 files (98.7% statement / 93.4% branch coverage on
  `src/`), plus a public-API surface regression test.

### Fixed

- The package's build output (`dist/`) previously type-checked cleanly but
  was broken at runtime: `tsc` doesn't copy the JSON config files
  `loadConfig.ts` reads via `fs` at startup. `pnpm build` now runs a copy
  step (`scripts/copy-config-assets.mjs`) so `dist/` is an actually-runnable
  artifact — verified by executing the compiled package directly, not just
  type-checking it.

### Known limitations

See `ARCHITECTURE.md` §7 for the full list. In short: the Task Analyzer is
a deliberately zero-cost keyword classifier, not a learned model; specialist
reviewer roles (legal/medical/religious/historical) have one dedicated
provider each with a generalist cross-vendor fallback; the Learning Layer is
a simple frequency heuristic; and there is no auth, multi-tenancy, or
persistence beyond the pluggable `MemoryStore` interface.
