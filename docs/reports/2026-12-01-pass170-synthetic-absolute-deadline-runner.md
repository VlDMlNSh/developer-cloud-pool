# Pass 170 — synthetic absolute-deadline child runner contract

Date: 2026-12-01  
Status: **VERIFIED (PR merge-result CI)** · production executor **NOT QUALIFIED** · Contour A **NOT ACCEPTED**

## Frozen target and scope

- Default branch: `Основной`
- Frozen base SHA: `34e8c055d20874966382a9de1b0c4ed341a667d2`
- Implementation branch: `feat/pass170-synthetic-absolute-deadline-runner-2026-12-01`
- PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/223
- Final PR head: `0813cba0704c7b2af89291985039fe902e7008df`
- Scope: add a benign, test-only Node child-process harness that applies an absolute deadline before spawn, after spawn, and while running; wire adversarial tests into Pool Contract Validation.
- Base relationship: 5 commits ahead / 0 behind; three changed files.

## Implementation

Added `scripts/synthetic-deadline-runner.mjs` and `scripts/synthetic-deadline-runner.test.mjs`; Pool Contract Validation runs the new suite.

The synthetic runner:
- requires an injected clock function and fails closed if missing or invalid;
- rejects an already-expired deadline before process creation;
- samples the clock again after spawn, subtracting startup time from the remaining budget;
- starts the timeout from the remaining absolute deadline, not a fresh configured duration;
- terminates the detached process group with SIGTERM and a bounded SIGKILL grace interval;
- bounds combined stdout/stderr and total argv bytes;
- invokes argv only with `shell:false`, and passes only a minimal PATH environment;
- returns a frozen, bounded result record after successful completion.

The workflow still asserts `POOL_DISPATCH_ENABLED` is disabled or unset. No provider, agent or D1 code was wired.

## Adversarial tests

Final suite: **7/7 passed, 0 failed**.

1. Benign child completes before its absolute deadline.
2. Already-expired task is rejected before spawn.
3. Deadline crossed during startup is rejected; spawn latency is deducted.
4. Running process is terminated at the deadline.
5. A SIGTERM-resistant descendant in the same process group is killed by the SIGKILL escalation.
6. Malformed deadline, missing/invalid clock, bad output limits and invalid argv fail closed.
7. Combined stdout/stderr overflow terminates the child.

This demonstrates the synthetic process-group/deadline contract only. It does not prove hard real-time enforcement; event-loop scheduling can delay a timer callback. A process deliberately escaping the process group is outside this test's guarantee.

## Strict limitations

This module is a **synthetic test harness only**, not a production sandbox/executor, admission controller or authorization grant. It:
- does not authenticate task envelopes or source events;
- does not acquire/renew/verify a durable lease or enforce fencing;
- does not monitor lease loss or re-read authoritative state before result publication;
- does not provide kernel, network, filesystem, container or microVM isolation;
- does not guarantee termination of a process that daemonizes into another session/process group;
- does not prove host teardown or secure workspace reuse;
- uses a caller-injected test clock; production trusted-clock provenance remains unverified.

No untrusted task commands, credentials or provider work were executed. Do not reuse this as an executor entrypoint.

## Reuse First and OSS scan

- Reused Node.js built-ins only: `node:child_process`, timers, Buffer, and built-in `node:test`. No package install, third-party SDK, agent framework or paid resource.
- Bubblewrap latest signed release observed on its release page: v0.13.1 (2026-10-14). It remains a conditional candidate, not installed or executed; runner namespace capabilities and licensing still need qualification. https://github.com/containers/bubblewrap/releases
- OpenHands latest observed signed release: v1.46.0 (2026-11-25). It remains an architecture candidate only; the persistent service/backend and secure host requirements do not fit the currently evidenced free/online host state. https://github.com/OpenHands/OpenHands/releases
- Decision: REUSE Node built-ins for this synthetic proof; DEFER runtime adoption of Bubblewrap/OpenHands pending host/isolation evidence.

## CI evidence

- Pool Contract Validation run [46716383419](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46716383419)
- Job: `142889481236`, SUCCESS.
- Job log confirms PR merge ref `refs/remotes/pull/223/merge`, merge-result SHA `b8ed701a647d1430de16a093dc46c33dd24dac0e`, combining PR head `0813cba0704c7b2af89291985039fe902e7008df` with frozen base `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- New tests: 7/7 passed; 0 failed.
- Existing pool security validator: PASS; `POOL_CONTRACT_VALIDATION=PASS`.
- Workflow YAML parser: 5/5 files PASS.
- Dispatch gate step passed; no dispatch occurred.
- Evidence is **PR merge-result CI**, not a standalone head-only run. Local tests NOT RUN.
- Runner emitted a non-failing Node.js 20 deprecation warning for the pinned `actions/checkout` ref; maintenance follow-up remains open.

## Current governance / runtime state

- PR #223 remains OPEN / DRAFT / UNMERGED; mergeable=true; formal reviews 0.
- PR #222 remains OPEN / DRAFT / UNMERGED; Pass 168 timeout planner candidate only.
- PR #219 remains OPEN / DRAFT / UNMERGED; this report/checkpoint/Context Window are maintained on its docs branch, not default.
- PR #188/#218 controller stack remains OPEN / DRAFT / UNMERGED and is not integrated into default. Do not wholesale merge/rebase the stack.
- Default branch still has no approved owner `/next` or Gemini controller entrypoint; no live dispatch.
- Active ruleset #26550182 targets `refs/heads/Основной`, requires PR and review-thread resolution, but 0 approvals and no required status checks. Classic branch protection API remains `protected=false`.
- Fresh SentinelX inventory: Free plan, 0 connected hosts, 1 offline, 2 user-disabled. No host was contacted, re-enabled or provisioned.
- Issues #140, #94, #96 remain open.

## Explicit non-actions and metrics

No live model/provider calls, no agent child runs, no dispatch, no secrets read, no account/quota identity verification, no hosted D1 writes, no host commands, no deployment, no merge, no production mutation, and no paid resources.

- Source/test/workflow change: 3 files.
- Tests: 7/7 PASS on PR merge-result.
- Local tests: NOT RUN.
- New dependencies: 0.
- Actual engineering time: NOT MEASURED.

## Next bounded step

Do not promote this harness to production. First qualify an approved online free host or ephemeral microVM backend, then integrate the real executor lifecycle with authenticated admission and durable lease/fencing. Only that runtime can consume the absolute deadline and enforce expiry, lease loss, artifact publication and teardown races.

**Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.**

Canonical MediaHub map (separate project): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
