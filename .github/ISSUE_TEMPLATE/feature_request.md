---
name: Feature request
about: Propose a new capability, module, policy, or config option
title: "[feature] "
labels: enhancement
---

## What's the task category or scenario this doesn't handle well today?

<!-- Ground this in something concrete: a task category from ARCHITECTURE.md
     §3, a policy from src/core/policy.ts, or a gap noted in
     ARCHITECTURE.md §7 / ROADMAP.md. -->

## Proposed change

<!-- Is this: a new capability + registry role, a new module, a new policy
     field, a config-only change, or something that touches src/modules?
     The last one gets more scrutiny — see CONTRIBUTING.md's "one rule that
     matters most" before proposing anything that needs a vendor name inside
     src/modules or src/core. -->

## Does this change any safety gate?

<!-- If this touches RiskAnalyzer, PublishingLayer, HumanizationEngine, or
     IndependentCritic's cross-vendor logic, explain exactly what changes
     and why the existing gate doesn't already cover it. -->

## Alternatives considered

<!-- Could this be done purely via config (providers.json /
     capability-registry.json / policies.json) instead of a code change? -->
