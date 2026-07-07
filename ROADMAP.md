# AIOS Roadmap

Each phase below is independently shippable and independently reviewable —
none depends on a later phase being started, and every phase before Phase 4
touches nothing outside this repo. See `ARCHITECTURE.md` for the module
design and `INTEGRATION_PLAN_REVERTWAY.md` for the RevertWay-specific
detail behind Phases 1–4.

## Phase 1 — Local CLI evidence checker for RevertWay drafts

**Goal:** a script, run by hand, that points `ResearchEngine` +
`EvidenceManager` + `VerificationEngine` at a draft MDX file and reports
which claims lack a source and which sources fall below the configured
support-strength bar.

- Input: a file path to a draft (outside this repo — RevertWay's `content/`
  tree, read-only).
- Output: a plain-text or JSON report to stdout — no file writes, no network
  calls beyond whatever provider is configured (mock, by default).
- Uses the existing `Orchestrator`/`ResearchEngine`/`VerificationEngine`
  as-is; no new modules required, only a new `examples/`-style entry point.
- Done when: a RevertWay editor can run one command against a draft evidence
  entry and get a claim-by-claim source-coverage report before opening a PR.

## Phase 2 — Independent critique pipeline

**Goal:** wire `IndependentCritic` into the same CLI flow so a draft gets a
second, cross-vendor opinion on its sourcing — not a publish/reject verdict,
a written critique for the human editor to read.

- Extend the Phase 1 script to also run the `review.academic` /
  `review.historical` / `review.religious` capability against the draft,
  with `crossVendorRequired: true` whenever the draft touches a
  high-stakes evidence category.
- Output gains a "critique" section alongside the evidence-coverage report.
- Still zero writes, zero auto-publish — this phase only adds a second
  opinion to read, exactly as `PublishingLayer` already refuses to
  auto-publish anything the Risk Analyzer flags as high/critical stakes.
- Done when: the CLI report includes both the evidence check and an
  independent critique, sourced from a provider in a different vendor
  family than whichever produced the draft (if the draft itself was
  AI-assisted) or from a dedicated specialist role (if the draft was
  human-written).

## Phase 3 — Copy-edit / humanisation pipeline

**Goal:** extend the CLI to lower-stakes content (`journey/` reflections,
`book-reviews/`) with `editing.copy` and the policy-gated `HumanizationEngine`.

- Deliberately sequenced after Phases 1–2, not before: this is the lowest
  stakes of the three content-facing pipelines, but it's also the one where
  the ethical gate in `HumanizationEngine` (only runs on content flagged
  `userAuthoredOrEdited`, refused in disallowed contexts) most needs to be
  exercised against real drafts before anything higher-stakes leans on it.
- Output: a suggested copy-edit pass, with humanization applied only when
  the draft is explicitly marked as human-authored/edited — never applied
  by default just because the content category is "low stakes."
- Done when: a `journey/` draft can go through the CLI and come back with
  copy-edit suggestions and (only if flagged) a humanized pass, both
  clearly separated in the output so the editor can tell what changed and
  why.

## Phase 4 — Optional RevertWay workspace integration

**Goal:** move from "CLI a human runs by hand" to "an importable dependency
inside RevertWay's own repo" — per `INTEGRATION_PLAN_REVERTWAY.md` §5,
via a pnpm workspace package (`packages/aios` + `"aios": "workspace:*"`).

- This is the first phase that touches the RevertWay repository at all, and
  only structurally: add `packages:` to its `pnpm-workspace.yaml`, vendor
  this package in, wire one import in a script or gated route that no
  public visitor can reach.
- No existing RevertWay route, page, or component changes.
- Explicitly optional: Phases 1–3 deliver their full value as a standalone
  CLI. This phase is worth doing only once that value has actually been
  used a few times and the friction of "run a separate script" is the thing
  worth removing.
- Done when: `import { createOrchestrator } from "aios"` resolves inside
  `revert-way` with a single `pnpm install`, in local dev and in a clean
  Vercel build, before any route actually calls it.

## Phase 5 — Real provider adapters

**Goal:** replace `MockProvider` entries in `config/providers.json` with
real `HttpJsonProvider` entries (or new adapters, if a vendor needs
something `HttpJsonProvider`'s generic contract doesn't cover) for the
capability roles Phases 1–3 actually exercised.

- Config-only change per `README.md`'s "Adding a new provider" section — no
  module in `src/modules` changes.
- New API keys live in AIOS's own `.env` (or CI secrets), named
  `AIOS_<PROVIDER_ID>_API_KEY`, per `INTEGRATION_PLAN_REVERTWAY.md` §4 —
  never merged into RevertWay's `.env.example` or exposed as
  `NEXT_PUBLIC_*`.
- Rolled out capability-by-capability, not all at once: start with whichever
  capability Phase 1/2 leaned on most (likely `research.web` or
  `review.academic`), confirm real outputs are actually better than the
  mock's placeholder text before switching the rest.
- Done when: at least one capability role in the registry resolves to a
  real vendor, `pnpm test` still passes against it (or a recorded fixture of
  its output), and the escalation ladder/confidence thresholds have been
  re-checked against real (not mock-default) confidence values.

## Safety gates before any automated publishing

These are non-negotiable, independent of phase, and mostly already true by
construction — listed here so they stay true on purpose, not by accident, as
real providers and real routes get added:

1. **No phase in this roadmap writes to `content/`.** RevertWay has no
   auto-publish mechanism to begin with; nothing here proposes building one.
2. **The Risk Analyzer's `requiresHumanReview` gate is never bypassed for
   RevertWay content.** Every evidence-category task in this domain is
   high/critical stakes by the existing category tables in
   `RiskAnalyzer.ts` — that should stay true even after Phase 5 swaps in
   real providers with real (possibly very high) self-reported confidence.
   `PublishingLayer.decide()` already enforces this by checking the risk
   gate before confidence; Phase 5 must not add a path around it.
3. **Cross-vendor independent review stays mandatory for religious/
   historical/academic content**, not just "on when convenient" — if a
   real-vendor phase leaves only one working provider for a specialist
   review role, that's a blocker for shipping that role, not a reason to
   relax `crossVendorRequired`.
4. **Humanization stays opt-in per draft, never per category.** A
   `journey/` reflection being "low stakes" is not the same as it being
   user-authored; `HumanizationEngine` must keep reading
   `task.context.userAuthoredOrEdited` rather than defaulting to true for
   an entire content type.
5. **Every phase that adds a real provider call also adds to the Memory
   Layer.** No capability role goes live against a real vendor without its
   outcomes being recorded — the Learning Layer's threshold suggestions are
   worthless (and the escalation ladder's "believed capable" claim is
   fiction) without real outcome data feeding them.
6. **Phase 4 (workspace integration) and Phase 5 (real providers) are
   independently reversible.** Removing the `aios` workspace dependency or
   reverting a provider entry to `mock` must not require touching any
   content file or route — if a future change makes that untrue, that
   change is the bug, not this roadmap.
