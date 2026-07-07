# Security Policy

## Supported versions

AIOS is pre-1.0. Until a stable release line exists, only the latest commit
on `main` receives security fixes.

| Version | Supported |
|---|---|
| 0.x (main) | ✅ |

## Reporting a vulnerability

**Do not open a public GitHub issue for a security vulnerability.**

Until this repository has a public remote with GitHub's private security
advisory feature enabled, report vulnerabilities directly to the maintainer
through whatever private channel you already have (do not post
proof-of-concept details anywhere public). Once a remote exists, prefer
GitHub's "Report a vulnerability" flow under the Security tab so the report
stays private end-to-end.

Please include:

- The module(s) or file(s) involved.
- Whether the issue is exploitable through the mock providers/examples
  shipped in this repo, or only in a deployment wired to real provider
  adapters (`HttpJsonProvider` + real credentials).
- A minimal reproduction if you have one.

## What counts as a security issue here

This is an orchestration library, not a hosted service — there's no
authentication layer or multi-tenant boundary in this repo to attack
directly. The security-relevant surface is mostly about **gate integrity**:

- Anything that lets a task bypass `RiskAnalyzer`'s
  `requiresHumanReview`/`requiresCrossVendorReview` flags.
- Anything that lets `PublishingLayer.decide()` return `published: true`
  when the risk gate should have blocked it.
- Anything that lets `HumanizationEngine` apply humanization without the
  `userAuthoredOrEdited` flag, or in a `disallowedContexts` entry.
- Credential handling in `HttpJsonProvider` (e.g., a change that logs or
  leaks an `apiKeyEnvVar` value).
- Prompt-injection-style content in a task or evidence item that could
  make a provider's response leak another task's data via the shared
  `MemoryStore`.

Bugs that only affect output quality (a bad classification, a wrong
capability match) are correctness issues — please file those as a normal
GitHub issue, not a security report.
