# PASS405 — five-profile Agent Orchestration Contract v1

**Date:** 2026-12-31  
**Status:** SUCCEEDED — specification published on the documentation branch; runtime NOT IMPLEMENTED; dispatch NOT RUN; Contour A NOT ACCEPTED.

## Target and scope

- Canonical code baseline: `Основной` @ `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Candidate code baseline inspected: PR #290 @ `6efcc3b45a74d8afeb7720f3526b246e26f10999`.
- Documentation branch baseline: `docs/pass372-current-runtime-and-persistent-host-audit-2026-12-27` @ `2d8cc278f3920afa7645287fc66122aa61335cc2`.
- Scope: one architecture contract, one report, one checkpoint and one Context Window refresh. No application code, workflow, schema or permission changes.

## Revalidation

- PR #288: OPEN/DRAFT/UNMERGED, head `bf966bfeb4598bc0f8d23e38560489e0f3c110f4`, formal reviews 0.
- PR #289: OPEN/DRAFT/UNMERGED, head `12e2cbee5326ad910d468e96c214193f520184e1`, formal reviews 0.
- PR #290: OPEN/DRAFT/UNMERGED, head `6efcc3b45a74d8afeb7720f3526b246e26f10999`, formal reviews 0.
- PR #283 docs branch: OPEN/DRAFT/UNMERGED, initial head `2d8cc278f3920afa7645287fc66122aa61335cc2`, formal reviews 0.
- Issue #96 OPEN/fail-closed. Issue #94 retains historical four-child topology language; a reviewed amendment is required before implementing a new fan-out contract.
- Ruleset #26550182 ACTIVE on canonical `refs/heads/Основной`: PR required, deletion/non-fast-forward prohibited, review-thread resolution required, approvals configured 0, no bypass actors, current-user bypass `never`.
- PR #290 exact-head workflows re-read: Pool Contract Validation run 52714797886 SUCCESS and Isolated D1 Ledger Proof run 52714797858 SUCCESS. Both are `push` runs on exact head `6efcc3b45a74d8afeb7720f3526b246e26f10999`. These validate the prior PASS403/404 code candidate, not this documentation change.
- Cloudflare whoami profile `user:9ca093e37f1ded64fa12e38f61b9cf8e`; account inventory contains only `c3bdc38d5b8dd4a3525add3674f4536a`. Existing Pages owner account `236595d3-f486-4aff-b485-f1c06dad2ea2` remains unavailable.

## Current implementation findings

1. `.github/workflows/next-event-controller.yml` performs only read-only Issue #96 owner-event attestation; permissions are read-only and its entrypoint reports dispatch/execution false, durable admission NOT RUN and provider call NOT RUN.
2. `.github/workflows/pool-supervisor.yml` is retired/heartbeat-only.
3. `.github/workflows/gemini-batch-dispatch-controller.yml` is NOT FOUND in the current canonical workflow directory.
4. The inspected sources do not demonstrate a live Cloud Pool Agent Registry, five-profile task dispatcher, isolated tool adapters, OpenHands QA worker or Goose audit worker.
5. Issue #96 prohibits live dispatch until admission, leases/fencing/recovery, identity, quota, security, exact-head CI and independent-review gates pass.

## Reuse First

Reviewed official upstream documentation for Gemini CLI subagents, Claude Code hooks, Aider Architect/lint/test, OpenHands automated QA and Goose subagents/tool permissions. Reuse decision: keep these as external adapters; reuse GitHub Issues/PRs/Actions and the existing D1 proof harness; build only Cloud Pool-specific task contract, dispatcher policy and evidence integration. No runtime was installed and no dependency was added. Goose subagent behavior is approval-mode-dependent; auditor permissions must not be weakened to enable delegation.

## Deliverable

Published `docs/architecture/AGENT-ORCHESTRATION-CONTRACT-V1.md`, defining:
- one dispatcher and one immutable Task Contract;
- exactly one implementation owner per task;
- five specialized profiles with distinct deliverables;
- conditional Aider patch-task rather than automatic parallel writing;
- independent worktrees/checkouts and write leases;
- Development Run, evidence digest and candidate-SHA binding;
- exact-head CI, runtime QA, security, provenance, quota and GitHub governance gates;
- explicit conflict-resolution requirement for historical Issue #94/#96 topology;
- no self-acceptance, no paid fallback, no secret-value inspection, no dispatch until gates pass.

The five registered profiles do not mean five child jobs on every run. Aider remains conditional. The per-run fan-out must be resolved through a reviewed Issue #96/task-schema change before dispatcher implementation.

## Verification and limitations

- Documentation consistency: manually checked against Issue #94/#96, workflow directory, read-only attestation script, retired supervisor, current PR refs and ruleset.
- Upstream source review: documentation-level only. No tool binaries installed/executed, no source vendored, and no security scan of upstream binaries performed.
- Markdown validation: manual review only.
- Code tests: NOT RUN — documentation-only change.
- Workflow CI for this documentation branch: NOT RUN — existing validation workflows do not match this documentation-only path/branch.
- PR #290 exact-head CI: VERIFIED separately as stated; it is not evidence for the documentation branch.
- Runtime agents: NOT RUN. Gemini/Claude/Aider/OpenHands/Goose dispatch: NOT RUN.
- Provider calls: 0. Secret values read: 0. D1 writes: 0. Cloudflare writes/deployments: 0. PR merges: 0. Production mutations: 0.

## Metrics

- Actual elapsed time: not instrumented.
- Deliverables: one contract, one report, one checkpoint and one Context Window update.
- New dependencies: 0. Runtime/workflow code changes: 0.
- Defects introduced: none observed in this documentation-only pass.
- Critical path: reconcile Issues #94/#96; implement admission plus durable lease/fencing/recovery; qualify worker profiles, quotas, audit and UI; restore Cloudflare owner-account connection.

## Blockers and next step

- Cloud Pool remains fail-closed. Do not dispatch any profile.
- Issue #94/#96 role/fan-out semantics require a reviewed schema/issue amendment.
- Cloudflare account identity mismatch persists.
- PR #288/#289/#290 and docs PR #283 remain unreviewed and unmerged.
- Contour A NOT ACCEPTED; Contour B BLOCKED.

Next bounded step: translate the immutable Task Contract into a pure schema/validator with adversarial tests on an isolated branch after resolving Issue #96 role/fan-out semantics. Preserve the existing read-only /next controller and dispatch-off gates.

Related:
- Contract: [AGENT-ORCHESTRATION-CONTRACT-V1.md](../architecture/AGENT-ORCHESTRATION-CONTRACT-V1.md)
- Issue #96: https://github.com/VlDMlNSh/developer-cloud-pool/issues/96
- Issue #94: https://github.com/VlDMlNSh/developer-cloud-pool/issues/94
- PR #290: https://github.com/VlDMlNSh/developer-cloud-pool/pull/290
- PR #283: https://github.com/VlDMlNSh/developer-cloud-pool/pull/283
- MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
