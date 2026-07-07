# Contributing to AIOS

Thanks for considering a contribution. This project is small and opinionated
on purpose — read `ARCHITECTURE.md` before proposing a structural change, and
please open an issue to discuss anything larger than a bug fix before
sending a PR.

## Getting set up

See the "Getting started" section of `README.md` — clone, `pnpm install`,
`pnpm test`. If that doesn't work in under five minutes on a clean machine,
that's a bug in onboarding and worth its own issue.

## The one rule that matters most

**Never hard-code a vendor name into `src/modules` or `src/core`.** Vendor
identity exists in exactly one place: `src/config/providers.json`, as data.
If a change requires an `if (vendorFamily === "...")` anywhere outside a
test, it's very likely the wrong change — capability routing should be
resolvable entirely from config. See `ARCHITECTURE.md` §1.

## Project conventions

- **File naming**: a file that exports a class is `PascalCase.ts` matching
  the class name (`TaskAnalyzer.ts` → `class TaskAnalyzer`). A file that only
  exports types/interfaces is `lowercase.ts` (`risk.ts`, `provider.ts`).
  Config data files are `kebab-case.json`.
- **One module, one file, one responsibility.** If a module needs a helper
  that isn't useful anywhere else, keep it private to that file rather than
  creating a new shared utility.
- **Strict TypeScript.** `strict` and `noUncheckedIndexedAccess` are on;
  don't work around them with `any` or non-null assertions — if a type is
  genuinely unprovable, that's usually a sign the function's contract needs
  narrowing, not a cast.
- **No comments that restate the code.** A comment should explain a
  non-obvious constraint, a policy reason, or a "why," not what the next
  line already says.

## Adding a capability or a provider

This should never require touching `src/modules`:

1. Add the provider to `src/config/providers.json` (id, vendor family, the
   capabilities it fills, cost profile, `privacySafe`, and an adapter —
   `mock` for tests/local dev, `http` for a real REST endpoint).
2. Reference that id from the relevant tier(s) in
   `src/config/capability-registry.json`.
3. Run `pnpm test` — `loadConfig()` will fail fast if you referenced a
   provider id that doesn't exist.

If a genuinely new *capability* is needed (not just a new provider for an
existing one), add it to the `Capabilities` constants in
`src/core/capabilities.ts` (optional — capability strings are open, this
just keeps a canonical name available) and give it a registry role entry.

## Tests

- Every module in `src/modules` should have a direct unit test, not just
  indirect coverage through `tests/orchestrator.test.ts`. The end-to-end
  orchestrator tests are for verifying stage composition and gate
  interactions, not for exercising each module's internal branches.
- `pnpm test:coverage` before opening a PR that touches `src/`. There's no
  hard-enforced threshold yet, but a PR that drops coverage on the files it
  touches should explain why in the description.
- New adapters (a new `Provider` implementation) should have tests that
  mock the transport (see `tests/httpJsonProvider.test.ts` for the pattern
  with `HttpJsonProvider` and `fetch`), not tests that make real network
  calls.

## Commit / PR conventions

- Commit messages: short imperative summary line, body explains *why* if
  it's not obvious from the diff. No fixed prefix convention is enforced.
- Keep PRs scoped to one concern. A bug fix doesn't need an accompanying
  refactor; a new capability doesn't need a config-format change bundled in.
- If your PR is safety-relevant (touches `RiskAnalyzer`, `PublishingLayer`,
  `HumanizationEngine`, or `IndependentCritic`'s cross-vendor logic), say so
  explicitly in the PR description and explain the specific gate you
  verified still holds.

## Code of conduct

Participation in this project is governed by `CODE_OF_CONDUCT.md`.

## Security issues

Do not open a public issue for a security vulnerability — see
`SECURITY.md`.
