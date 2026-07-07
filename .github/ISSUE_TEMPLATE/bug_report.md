---
name: Bug report
about: Something in AIOS doesn't behave the way the architecture says it should
title: "[bug] "
labels: bug
---

## What happened

<!-- A clear, concise description of the bug. -->

## Expected behavior

<!-- What you expected instead, ideally with a pointer to the relevant
     section of ARCHITECTURE.md if the expectation comes from there. -->

## Reproduction

<!-- Minimal steps to reproduce. If possible, a snippet using
     `createOrchestrator()` and a task input, or a modified example from
     `examples/`. -->

```ts
// minimal repro here
```

## Environment

- AIOS version (see `VERSION` or `package.json`):
- Node version (`node -v`):
- Package manager + version (`pnpm -v`):
- OS:

## Which gate, if any, does this affect?

<!-- If this touches RiskAnalyzer, PublishingLayer, HumanizationEngine's
     policy gate, or IndependentCritic's cross-vendor enforcement, say so
     explicitly — these get prioritized differently from output-quality bugs.
     See SECURITY.md if this is a gate-bypass rather than a quality issue. -->
