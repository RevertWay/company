# AIOS Architecture

## 1. Overview

AIOS answers one question for every task: **how should this work be done**,
not **which AI should do it**. The distinction matters because "which AI" is
a fact about July 2026; "how" — understand, plan, route by capability,
escalate only when needed, verify, critique independently, humanize under a
policy gate, audit, publish-or-defer — is a fact about doing AI-assisted work
safely, and should still be true after every model named in this repo has
been replaced.

Three architectural commitments follow from that, and everything else in
this document is a consequence of them:

1. **Capabilities are the unit of routing, not vendors.** A `Capability` is
   an open string (`"reasoning.deep"`, `"review.legal"`, `"code.review"`…).
   The only place a vendor name appears is `config/providers.json` — a data
   file, never a code path.
2. **Gate on stakes before you optimise for quality.** The Risk Analyzer
   decides privacy level, stakes, reversibility, and review requirements
   *before* the Capability Router picks a model — a brilliant answer from an
   ineligible or unreviewed provider is not a candidate.
3. **The weakest signal caps confidence.** Confidence scoring takes the
   *minimum* of provider self-confidence, evidence consistency, and
   independent-review outcome — never an average. One failing gate is
   enough to force human review, by design (brief principle #7: admit
   uncertainty rather than fabricate certainty).

## 2. Module map

| Module | File | Responsibility |
|---|---|---|
| Task Analyzer | `modules/TaskAnalyzer.ts` | Infers category, reasoning depth, required capabilities, and internet/citation/coding/image/design/human-review hints from raw text — zero-cost, fully local, no user prompts. |
| Risk Analyzer | `modules/RiskAnalyzer.ts` | Classifies privacy level, stakes, and reversibility; decides human-review and (cross-vendor) independent-review requirements. Runs independently of category — two tasks in the same category can land on opposite sides of every field. |
| Privacy Manager | `modules/PrivacyManager.ts` | The privacy gate: filters the candidate provider pool by privacy level *before* any quality ranking happens. `restricted` → local-only; `sensitive` → any `privacySafe` provider. |
| Capability Router | `modules/CapabilityRouter.ts` | Resolves "who can do X" from the capability registry + privacy gate. Never contains a vendor name or an if/else on a model. |
| Cost Optimizer | `modules/CostOptimizer.ts` | The escalation ladder: try the cheapest eligible candidate, escalate one tier at a time on low confidence, stop after `cost.maxEscalations`. |
| Execution Engine | `modules/ExecutionEngine.ts` | The single place that turns "capability X, please" into a routed, escalation-managed provider call. Every stage that talks to a provider goes through this. |
| Planning Engine | `modules/PlanningEngine.ts` | Builds the ordered stage list for one task — research/critique/verification/humanization are switched on only when the task analysis or risk assessment calls for them. |
| Research Engine | `modules/ResearchEngine.ts` | Gathers sources via the research/fact-check capability and turns provider output into evidence items. |
| Evidence Manager | `modules/EvidenceManager.ts` | Owns the claim → source ledger per task; evaluates it against the Evidence Policy. |
| Verification Engine | `modules/VerificationEngine.ts` | Reduces the evidence ledger to a single consistency score for confidence scoring. |
| Independent Critic | `modules/IndependentCritic.ts` | Enforces "a model never grades its own homework" — when cross-vendor review is required, the reviewer is guaranteed by construction to come from a different vendor family than the author. |
| Humanization Engine | `modules/HumanizationEngine.ts` | The Humanization Policy gate: only runs on content flagged `userAuthoredOrEdited`, and refuses outright in disallowed contexts (undisclosed academic submissions, bylines, legal filings). |
| Quality Assurance Layer | `modules/QualityAssuranceLayer.ts` | Final compliance sweep — did every gate that was supposed to run actually pass? |
| Publishing Layer | `modules/PublishingLayer.ts` | The final gate. The risk gate always wins over confidence: a HIGH-confidence output on a task flagged for mandatory human review still does not auto-publish. |
| Confidence Scoring Engine | `modules/ConfidenceScoringEngine.ts` | Aggregates provider self-confidence, evidence consistency, and independent-review outcome into HIGH/MEDIUM/LOW + a routing consequence. |
| Memory Layer | `modules/MemoryLayer.ts` + `modules/stores/*` | Records what actually happened (provider, tier, escalations, outcome) behind a pluggable `MemoryStore` (in-memory or file-backed ndjson). |
| Learning Layer | `modules/LearningLayer.ts` | Reads memory to nudge a capability/tier's confidence threshold based on measured success rate — a bounded frequency heuristic, not a claimed ML model (see §7). |

## 3. Routing algorithm

```mermaid
flowchart TD
    A[Task Input] --> B[Task Analyzer]
    B --> C[Risk Analyzer]
    C --> D[Planning Engine]
    D --> E[Capability Router + Privacy Manager]
    E --> F{research needed?}
    F -- yes --> G[Research Engine → Evidence Manager]
    F -- no --> H
    G --> H[Execution Engine + Cost Optimizer]
    H --> I{independent review required?}
    I -- yes --> J[Independent Critic\ncross-vendor if flagged]
    I -- no --> K
    J --> K{claims to verify?}
    K -- yes --> L[Verification Engine]
    K -- no --> M
    L --> M{public-facing?}
    M -- yes --> N[Humanization Engine\npolicy-gated]
    M -- no --> O
    N --> O[Quality Assurance Layer]
    O --> P[Confidence Scoring Engine]
    P --> Q[Publishing Layer]
    Q --> R{risk gate requires human?}
    R -- yes --> S[Hold for human sign-off]
    R -- no --> T{confidence HIGH?}
    T -- yes --> U[Auto-publish]
    T -- no --> S
```

Stage-by-stage, mapped to the brief's ten routing factors:

| # | Factor | Resolved at |
|---|---|---|
| 1 | Task category | Task Analyzer |
| 2 | Reasoning depth / complexity | Task Analyzer → confirmed by Capability Router's tier choice |
| 3 | Stakes | Risk Analyzer |
| 4 | Reversibility | Risk Analyzer |
| 5 | Internet requirement | Task Analyzer (per-claim, not per-category — a "writing" task citing this quarter's numbers needs it as much as a "research" task) |
| 6 | Citation requirement | Task Analyzer + Evidence Policy |
| 7 | Multiple-opinion requirement | Risk Analyzer → Independent Critic (cross-vendor when flagged) |
| 8 | Coding requirement | Task Analyzer |
| 9 | Image-generation / design requirement | Task Analyzer |
| 10 | Human-review requirement | Risk Analyzer, with the Publishing Layer enforcing it as the final, un-overridable gate |

### The escalation ladder

`CostOptimizer.runWithEscalation` walks the routed candidate list in the
order set by `cost.startTier` (default: cheapest → secondary → primary),
invoking one at a time. It stops at the first result whose self-reported
confidence clears the threshold for the task's stakes:

| Stakes | Confidence threshold |
|---|---|
| critical | 0.90 |
| high | 0.80 |
| medium | 0.65 |
| low | 0.50 |

If every candidate up to `cost.maxEscalations` fails to clear the bar, the
run is marked `exhausted` and the Publishing Layer routes it to a human
instead of trying a further model — the ladder has a floor.

## 4. Capability registry

`config/capability-registry.json` is the only place that says "reasoning.deep
is filled, in priority order, by these provider IDs." Format:

```json
{
  "roles": [
    { "capability": "code.review", "primary": ["reasoner-balanced-a"], "secondary": ["generalist-b"], "cheapest": ["local-coder"] }
  ]
}
```

`primary` / `secondary` / `cheapest` are tiers, not a strict cost ordering —
`cost.startTier` in `policies.json` decides which tier the escalation ladder
tries first. Adding a capability means adding a role entry here; it never
means adding a branch in `CapabilityRouter.ts`.

## 5. Configuration system

Three zod-validated JSON files, loaded and validated by `config/loadConfig.ts`:

- **`providers.json`** — the vendor roster. `id`, `vendorFamily` (opaque —
  used only by the cross-vendor diversity check), `capabilities`,
  `costProfile`, `privacySafe`, and an `adapter` (`mock` or `http`).
- **`capability-registry.json`** — capability → provider priority (§4).
- **`policies.json`** — the eight policies named in the brief, each an
  independent, typed config block: `humanization`, `evidence`, `citation`,
  `internet`, `privacy`, `academic`, `security`, `cost`.

`loadConfig()` accepts path overrides, so a host application (or a test) can
point at its own config directory without forking this repo.

`loadConfig()` also runs `validate.ts`'s `validateProviderReferences()` after
parsing both files: every provider id referenced anywhere in
`capability-registry.json` must exist in `providers.json`, checked eagerly at
load time. Without this, a typo'd id only surfaced the first time some task
happened to route to that capability — an audit finding fixed before v0.1.0.

## 5a. Build output

`pnpm build` does not simply run `tsc`. Two things had to be true for
`dist/` to be a real, consumable artifact rather than something that only
type-checks:

- **`tsconfig.build.json`** (extending the root `tsconfig.json`, which is
  `noEmit: true` and covers `src` + `examples` + `tests` for type-checking
  only) restricts emission to `src/**/*.ts` with `rootDir: "src"`, so
  `dist/` mirrors `src/` directly instead of also containing compiled
  copies of the examples and tests.
- **`scripts/copy-config-assets.mjs`** copies `src/config/*.json` into
  `dist/config/` after `tsc` runs. `loadConfig.ts` reads those files via
  `fs.readFileSync` at runtime, relative to its own compiled location —
  `tsc` never copies non-source assets, so without this step `dist/` passed
  every type check while being broken the instant anything actually called
  `loadConfig()`. This was caught by running the compiled output directly
  (`node -e "import('./dist/index.js')..."`), not by `tsc --noEmit` alone —
  worth remembering before trusting a type-check as proof a build works.

## 6. Example execution pipelines

`examples/research-task.ts`, `examples/coding-task.ts`, and
`examples/publish-task.ts` run three shapes through the same orchestrator:

- **Research** — category triggers the `research` and `verification` stages;
  evidence consistency and (cross-vendor) independent review both feed the
  confidence score.
- **Coding** — a medium-stakes, reversible task skips research, critique, and
  humanization entirely; the cheapest capable provider (a local coder) wins
  without escalation.
- **Legal drafting** — critical stakes, hard-to-reverse, always
  human-reviewed and always cross-vendor-critiqued regardless of how
  confident the drafting model reports itself to be.

Run any of them with `pnpm example:research` (etc.) to see the full stage
trace, the routing decision, and the publish/hold verdict.

## 7. Known limitations & future enhancements

Honesty about what this reference implementation is and isn't:

- **Task Analyzer is keyword-based, not learned.** It's deliberately a
  zero-cost local classifier (the brief's own principle: don't spend a
  premium model call on classification). For inputs it can't confidently
  place, wire a `classification` capability provider in front of it rather
  than growing the regex list indefinitely.
- **Mock providers can't return structured citations or verdicts.**
  `ResearchEngine` and `IndependentCritic` derive evidence/pass-fail from
  self-reported confidence because that's the only structured signal a mock
  provider can honestly produce. A real research provider returning
  per-source URLs, or a real critic returning a structured verdict, plugs in
  without changing any module — only `providers.json` changes — but the
  quality of evidence/verdict parsing genuinely depends on that upgrade.
- **Specialist reviewer roles (legal/medical/religious/historical) currently
  have only one dedicated provider each**, with a general deep-reasoner as
  the cross-vendor fallback. A real deployment doing meaningful volume of
  legal or medical review should provision at least two independent
  specialist services so cross-vendor critique is a real second opinion, not
  a generalist stand-in.
- **Learning Layer is a bounded frequency heuristic**, not a bandit or
  Bayesian model — intentionally, so as not to claim sophistication a
  reference implementation with mock-provider sample sizes can't back up.
  Swap the class, not its interface, once real outcome volume justifies it.
- **No persistence beyond the pluggable `MemoryStore`.** `FileBackedStore`
  writes ndjson and reads the whole file per query — fine at reference
  scale, not at production task volume. A real deployment wants a proper
  store (Postgres, SQLite, whatever already exists in the host
  infrastructure) behind the same `MemoryStore` interface.
- **No authentication, rate-limiting, or multi-tenant isolation** — this is
  an orchestration core, not a hosted service. Wrapping it behind an API
  layer (for RevertWay or any other consumer) is intentionally out of scope
  here.
- **Cost figures are relative, not measured.** `costProfile.relativeCost` is
  a config-time guess. Feeding real per-call cost back through the Memory/
  Learning layers is the natural next step once there's real usage to learn
  from.
