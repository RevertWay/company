# AIOS — AI Orchestration Layer

A vendor-agnostic system that analyses a task, assesses its risk, builds an
execution plan, and routes each step to whichever **capability** — not
vendor — is best suited, cheapest, or most private. See
[`ARCHITECTURE.md`](./ARCHITECTURE.md) for the full design.

No cloud model is wired in. Every provider in this repo is either a
deterministic `MockProvider` (so the pipeline runs and tests pass without
API keys or network access) or a generic `HttpJsonProvider` shim you point at
a real endpoint via config. Swapping, adding, or retiring a real vendor is a
change to `src/config/providers.json` — never to the modules in `src/modules`.

## Quickstart

```bash
pnpm install
pnpm test              # unit + end-to-end tests (mock providers, no network)
pnpm example:research  # run one task through the pipeline and print the trace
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
  providers/
    ProviderRegistry.ts        instantiates providers from config
    adapters/MockProvider.ts   deterministic stand-in used by tests/examples
    adapters/HttpJsonProvider.ts  generic REST adapter for any real vendor
  modules/         one file per module from the architecture (see ARCHITECTURE.md)
  orchestrator.ts  composition root — wires every module together, runs the pipeline
  index.ts         public package exports
examples/          three runnable pipelines (research / coding / high-stakes legal)
tests/             vitest suite covering routing, gating, escalation, and one e2e run per risk tier
```

## Adding a new provider

Edit `src/config/providers.json` only:

```json
{ "id": "my-new-model", "vendorFamily": "family-z", "capabilities": ["writing.general"],
  "costProfile": { "relativeCost": 1, "relativeLatency": 1 }, "privacySafe": false,
  "adapter": { "type": "http", "url": "https://api.example.com/v1/generate", "apiKeyEnvVar": "MY_NEW_MODEL_KEY" } }
```

Then reference `"my-new-model"` from any tier in `capability-registry.json`.
No TypeScript changes required.

## Status

This is a working reference implementation, not a claim of "production
battle-tested at scale." See "Known limitations & future enhancements" at the
end of `ARCHITECTURE.md` for what's deliberately simplified and what a real
deployment should replace first.
