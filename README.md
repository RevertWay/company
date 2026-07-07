# AIOS — AI Orchestration Layer

**v0.1.0 release candidate.** A vendor-agnostic system that analyses a task,
assesses its risk, builds an execution plan, and routes each step to
whichever **capability** — not vendor — is best suited, cheapest, or most
private. Full design in [`ARCHITECTURE.md`](./ARCHITECTURE.md).

No cloud model is wired in. Every provider in this repo is either a
deterministic `MockProvider` (so the pipeline runs and tests pass without API
keys or network access) or a generic `HttpJsonProvider` shim you point at a
real endpoint via config. Swapping, adding, or retiring a real vendor is a
change to `src/config/providers.json` — never to the modules in `src/modules`.

## Getting started

Prerequisites: **Node ≥ 20.9** and **pnpm** (`corepack enable` will fetch the
pinned version automatically via the `packageManager` field).

```bash
git clone <this-repo-url> aios
cd aios
pnpm install         # ~15s on a warm cache
pnpm test            # 85 tests, no network access, finishes in ~1s
pnpm example:research
```

That's the whole loop — clone to a passing test run to a working example, no
API keys, no `.env` file, no external service. On a normal connection this
is a two-to-three-minute round trip, most of which is `pnpm install`.

Expected output from `pnpm example:research` (abridged):

```
=== Research task ===
category-driven stages: task_analysis → risk_assessment → planning → capability_assignment → research → execution → ...
  · execution  provider=academic-reviewer-l  {"escalations":1,"exhausted":true}
  · independent_critique  provider=reasoner-deep-a  {"passed":false,"crossVendorEnforced":true}
confidence: LOW (require_human_review)
published: false  requiresHumanAction: true  (risk gate requires human sign-off regardless of confidence)
```

If you see stage names and a `published`/`requiresHumanAction` verdict like
that, it's working — the mock providers deliberately don't hand out easy
confidence, so seeing `LOW`/`MEDIUM` outcomes and human-review holds in the
examples is expected, not a bug.

### Other useful commands

```bash
pnpm typecheck        # type-check src + examples + tests (no emit)
pnpm build            # compile src/ to dist/ and copy config JSON alongside it
pnpm test:coverage     # vitest with a coverage report
pnpm example:coding
pnpm example:publish
```

## Folder structure

```
src/
  core/            domain types shared by every module — no vendor logic lives here
  config/          the three data files that define system behaviour, + zod validation
    providers.json            the ONLY file where a vendor name appears, as data
    capability-registry.json  capability → provider priority per tier
    policies.json             the 8 configurable policies
    validate.ts                fails fast at load time if the registry references an unknown provider id
  providers/
    ProviderRegistry.ts        instantiates providers from config
    adapters/MockProvider.ts   deterministic stand-in used by tests/examples
    adapters/HttpJsonProvider.ts  generic REST adapter for any real vendor
  modules/         one file per module from the architecture (see ARCHITECTURE.md)
  orchestrator.ts  composition root — wires every module together, runs the pipeline
  index.ts         public package exports
examples/          three runnable pipelines (research / coding / high-stakes legal)
tests/             85 tests: routing, gating, escalation, policy edges, and full e2e runs
scripts/           build-support scripts (copying config assets into dist/)
.github/           issue/PR templates, Dependabot, CI workflow
```

## Adding a new provider

Edit `src/config/providers.json` only:

```json
{ "id": "my-new-model", "vendorFamily": "family-z", "capabilities": ["writing.general"],
  "costProfile": { "relativeCost": 1, "relativeLatency": 1 }, "privacySafe": false,
  "adapter": { "type": "http", "url": "https://api.example.com/v1/generate", "apiKeyEnvVar": "MY_NEW_MODEL_KEY" } }
```

Then reference `"my-new-model"` from any tier in `capability-registry.json`.
No TypeScript changes required — and if you typo the id, `loadConfig()` will
tell you immediately instead of failing the first time that capability is
actually routed.

## More documentation

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — module responsibilities, the
  routing algorithm, capability registry format, and known limitations.
- [`ROADMAP.md`](./ROADMAP.md) — the phased build-out from CLI tool to real
  provider adapters, with non-negotiable safety gates.
- [`INTEGRATION_PLAN_REVERTWAY.md`](./INTEGRATION_PLAN_REVERTWAY.md) — a
  concrete (not-yet-executed) plan for consuming this package elsewhere.
- [`CONTRIBUTING.md`](./CONTRIBUTING.md) — conventions, how to add a
  capability/provider, test expectations.
- [`CHANGELOG.md`](./CHANGELOG.md) — what shipped in each release.
- [`SECURITY.md`](./SECURITY.md) — how to report a vulnerability.

## Status

This is a working reference implementation: 85 tests, 98.7% statement
coverage on `src/`, three runnable example pipelines, and a `dist/` build
that's been executed directly (not just type-checked). It is **not** a claim
of "battle-tested in production at scale" — see "Known limitations & future
enhancements" at the end of `ARCHITECTURE.md` for what a real deployment
should harden first.

## License

[MIT](./LICENSE)
