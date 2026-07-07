# AIOS ↔ RevertWay Integration Plan

**Status: planning only. Nothing in this document has been executed. RevertWay's
repository, dependencies, routes, content, and environment are untouched.**

## 0. What RevertWay actually is (so the plan isn't generic)

Read from the live repo at `C:\Users\Agnieszka Kasperek\revert-way`, not assumed:

- Next.js 16 / React 19 content site, deployed as a mostly-static build
  (`velite build && next build`, `pagefind` for search) — almost certainly on
  Vercel given the toolchain (postbuild indexing, `NEXT_PUBLIC_SITE_URL`,
  `next-themes`, i18n via `app/[locale]`).
- **No database.** Content is MDX under `content/` (articles, research
  papers, an `evidence/` library split by source type — academic papers,
  archaeology, coins, manuscripts, hadith, Quran, primary sources — plus
  `entities/` for people/periods/regions/topics). Publishing a piece of
  content *is* committing a file and letting the build pick it up.
- A real citation/evidence discipline already exists in code:
  `lib/citation.ts`, `lib/evidence-categories.ts`, `lib/review-status.ts`.
  This site already has an editorial standard for "every claim needs a
  source" — which is exactly what AIOS's Evidence Manager / Verification
  Engine / Independent Critic were built to enforce.
- Subject matter is early Islamic history, hadith, and Quranic studies —
  contested, sourced, high-stakes-to-get-wrong content. This is precisely
  the `review.religious` / `review.historical` / `review.academic` territory
  the capability registry already models.
- Two existing API routes (`app/api/contact`, `app/api/newsletter`) are
  simple, working, low-value integration targets — plain email/subscriber
  relays with rate limiting and a honeypot. **AIOS has nothing to add here.**
- `pnpm-workspace.yaml` exists but currently has no `packages:` field — this
  is a single-package repo today, not yet a monorepo, despite having a
  workspace file (it's there for `allowBuilds`/`overrides` only).

## 1. What AIOS should handle first

Ordered by how well-contained and how low-stakes-if-wrong each one is:

1. **Citation/evidence verification on draft content, before it's committed.**
   Feed a draft MDX file's body through `ResearchEngine` +
   `EvidenceManager` + `VerificationEngine` and get back: which claims lack
   a source, which sources are weak, and a consistency score against
   `lib/citation.ts`'s existing schema. This is a direct, structural match —
   RevertWay already has the taxonomy AIOS's evidence ledger is built to
   check against.
2. **A second, independent read on a draft's sourcing before publication** —
   `IndependentCritic` with `crossVendorRequired: true`, using the
   `review.religious` / `review.historical` / `review.academic` capability
   depending on the content's evidence category. This produces a written
   critique for the human editor to read, not a verdict that publishes
   anything.
3. **Copy-editing assistance** on lower-stakes pages (`journey/` reflections,
   `book-reviews/`) — `writing.general` / `editing.copy` capabilities. Good
   pilot precisely *because* it's low stakes: a bad output here is an
   editing miss, not a sourcing error in a hadith claim.

All three are **author-time, offline, advisory** — none of them touch a live
route, a database, or a deploy.

## 2. What must remain manual

- **Committing anything to `content/`.** There is no "auto-publish" path in
  RevertWay's architecture to begin with — content becomes live by a human
  running `git commit`/`git push` and Vercel building the result. AIOS's own
  Publishing Layer would refuse to auto-publish this category anyway (stakes
  = high/critical, `requiresHumanReview` = true by construction), but it's
  worth stating plainly: there is no code path, now or in any phase below,
  where AIOS writes into `content/` on its own.
- **Any change to the editorial taxonomy itself** — `lib/citation.ts`,
  `lib/evidence-categories.ts`, `lib/review-status.ts`, `lib/paper-categories.ts`.
  These encode editorial policy decisions; AIOS reads them as ground truth,
  it doesn't propose changes to them.
- **Contact form and newsletter signup.** No AI task exists here worth
  automating; leave `app/api/contact` and `app/api/newsletter` exactly as
  they are.
- **Anything under `app/`, `lib/`, or the existing route tree**, until a
  specific, reviewed change is scoped. This plan does not propose touching
  any existing file.

## 3. Routes / components affected

**Right now: none.** Phase 1 below runs AIOS as a standalone CLI against a
local MDX file — it never imports into, builds with, or deploys alongside
`revert-way`.

**If/when code-level integration happens** (Phase 3, not now): one new,
unrouted, non-public entry point — e.g. a local script
(`scripts/review-draft.ts`) or, later, an internal-only API route
(`app/api/editorial-assist/route.ts`) gated behind a header/token so it's
not reachable by a normal visitor. No existing route, page, or component
needs to change for any of the first three use cases in §1 — they operate on
files, not on the running site.

## 4. Environment variables

**Right now: none.** Phase 1 uses AIOS's existing `MockProvider`s — no
network calls, no API keys, no changes to `.env.example` or Vercel's
environment settings.

**When a real provider is wired in** (Phase 4, not now): new keys are scoped
to AIOS's own config, not RevertWay's:

- A separate `aios/.env` (gitignored), read only by AIOS's provider adapters
  — never merged into `revert-way/.env.example`.
- Naming convention `AIOS_<PROVIDER_ID>_API_KEY` (matches
  `HttpJsonProvider`'s `apiKeyEnvVar` field in `providers.json`), so
  RevertWay's own env surface stays exactly as documented today.
- If a future phase runs AIOS-backed checks in CI (e.g., a PR check that
  fails if a new evidence entry has no source), the key would be added as a
  **CI secret for that job only** — not as a `NEXT_PUBLIC_*` variable, and
  never exposed to the client bundle.

## 5. Integration path: which of the four, and why

| Option | How it'd work | Verdict |
|---|---|---|
| **(a) Local package dependency** (`"aios": "file:../aios"` or `link:`) | pnpm links the sibling folder directly. | Works for local dev only. **Breaks in Vercel**, which clones only the `revert-way` repo — a relative `file:` path outside it doesn't exist in that checkout. Would need vendoring or publishing to actually ship, which defeats the "just link it" simplicity. |
| **(b) Separate service** (AIOS runs as its own HTTP process; RevertWay calls it) | RevertWay's `HttpJsonProvider`-style call to a hosted AIOS endpoint. | Real isolation, but means standing up, hosting, securing, and monitoring a second service *before* there's a single live feature that needs it. Right sizing for later, if AIOS ever serves a real-time user-facing feature — wrong sizing for "author-time editorial assistant." |
| **(c) Git submodule** | Vendors AIOS's git history into `revert-way` at a pinned commit. | Submodules are the most operationally fragile of the four for a small team: easy to forget `--init`/update, and most CI providers (Vercel included) need extra configuration to check them out at all. Not worth the friction here. |
| **(d) pnpm/npm workspace package** | Add `packages:` to `revert-way`'s existing `pnpm-workspace.yaml`, place AIOS at `packages/aios`, depend on it as `"aios": "workspace:*"`. | **Recommended.** One lockfile, one repo, no network fetch, no vendoring step — and it's the only option that survives a clean Vercel checkout without extra config, because pnpm workspaces are natively understood by Vercel's build. |

### Recommendation: (d), pnpm workspace package

Justification, specifically for this codebase:

- `revert-way` already ships a `pnpm-workspace.yaml` — the activation energy
  is adding one `packages:` key and moving a folder, not introducing a new
  tool.
- It's the only option where **adding the dependency and affecting the live
  site are fully decoupled**: dropping `packages/aios` into the tree and
  even writing `import { createOrchestrator } from "aios"` somewhere
  changes nothing a visitor experiences until that import is actually
  wired into a reachable route — same in principle as (a), but (d) is the
  one that still works after `git clone && pnpm install` on a fresh machine
  or in CI.
- It keeps AIOS's own tests, build, and version history intact as a
  distinct package — this plan is not proposing to merge AIOS's *code* into
  `revert-way`'s `src`, only to make it an addressable workspace dependency.
- Moving to it is itself a safe, reversible, inert change (add a config key,
  copy a directory, run `pnpm install`) that can be done on a feature branch
  and reviewed in a PR with zero production impact — which is the right
  next step once you're ready to move past pure-CLI usage, not something
  that needs to happen today.

## 6. Suggested phased rollout (for later — not started)

| Phase | What happens | Touches RevertWay? |
|---|---|---|
| 0 (today) | AIOS exists standalone, committed, tested. | No. |
| 1 | Run AIOS as a local CLI against exported MDX drafts; read results by hand before committing. | No — reads files, writes nothing back automatically. |
| 2 | Add `packages:` to `pnpm-workspace.yaml`, vendor AIOS in as `packages/aios`, wire one `import` in a script that isn't called from any route. | Structural only, on a branch, no runtime path reachable. |
| 3 | Add one internal, non-public entry point (script or gated API route) that runs the Phase-1 checks automatically for a human to read. | First real code path — small, reviewable, still produces reports, not commits. |
| 4 | Replace `MockProvider`s with a real vendor via `HttpJsonProvider` + `AIOS_*` env vars, scoped to CI or an internal tool. | Adds secrets, still no auto-publish path. |

Each phase is a separate, reviewable change. This document only asks for
sign-off on the *direction* (§5) — no phase past 0 is being executed now.
