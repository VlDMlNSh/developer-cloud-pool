# Pass 169 — executor deadline enforcement boundary audit

Date: 2026-12-01  
Status: **VERIFIED (source and governance audit)** · runtime remediation **BLOCKED** · Contour A **NOT ACCEPTED**

## Frozen target and scope

- Canonical default: `Основной` @ `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Working documentation branch: `docs/next-agent-pool-operating-model-2026-12-01`.
- Inspected candidate controller stack: PR #188 head `78d9c64ef515e5e36520578028014414daa54fb4`; PR #218 head `2d1d2fb30a7cc1eec87c8dcd4d90892cd8c13608`.
- Scope: locate a real executor admission/start/runtime boundary, inspect existing lease and synthetic execution contracts, verify host availability and decide whether an honest current-default deadline fix is possible.
- No source/runtime change, workflow dispatch, provider call, D1 write, host command, deployment, merge or production mutation.

## Finding — no current-default executor boundary to patch

The recursive tree of frozen default SHA contains only:
- `scripts/pool-supervisor.mjs`, which is a heartbeat-only retired-dispatch guard;
- `.github/workflows/pool-worker.yml`, which explicitly exits and refuses legacy worker execution;
- `.github/workflows/dsh-runtime-evaluation.yml`, which is a manual package/profile smoke test with no model call or credentials;
- `proofs/d1-ledger/src/acquire-attempt-lease.mjs`, a D1 lease adapter;
- `proofs/d1-ledger/src/worker.mjs`, an inert 404 proof entrypoint.

There is no production executor process, executor start handler, task cancellation supervisor, or runtime consumer of `deadlineAt` on current default. Consequently a new helper that merely validates timestamps would not enforce an actual execution deadline. No such disconnected helper was added.

## Candidate-stack review (not canonical, not deployable)

PR #218 / PR #188 contain:
- a pure synthetic process harness with detached process-group SIGTERM/SIGKILL and a descendant-survival test;
- a Docker sandbox smoke contract with immutable image, `--network=none`, read-only rootfs, dropped capabilities, no-new-privileges, non-root UID, bounded CPU/memory/PIDs and tmpfs;
- a backend admission evaluator requiring microVM or dedicated-host isolation and signed-attestation verifier callback;
- a D1 lease acquisition adapter that uses a trusted clock after backend attestation retrieval and returns `dispatch:false` and `executionAuthorized:false`.

These components do not constitute a live executor. The synthetic harness is a test-only child process runner. Docker smoke is a candidate sandbox proof, not a production executor. The backend evaluator delegates cryptographic signature verification to an injected callback; its test fixture uses a synthetic verifier. The lease adapter grants a lease record, not execution authority.

The executor deadline state machine remains unimplemented:
1. admission must bind `targetSha`, `attemptId`, lease generation and immutable `deadlineAt`;
2. immediately before spawn, sample a trusted clock and reject if expired or if the lease is no longer current;
3. derive process timeout from `max(0, deadlineAt - trustedNow)`, never restart the full configured duration after delayed start;
4. during execution, enforce deadline and lease/fencing loss by terminating the complete process group/container;
5. before accepting artifacts/status, re-read authoritative lease/fencing state and reject stale workers;
6. teardown must be confirmed before workspace/runner reuse; ambiguous expiry/termination outcomes fail closed.

This requires a real executor callsite and a trusted cancellation/lease monitor. It cannot be honestly implemented on default without first admitting the executor runtime itself.

## Reuse First and runtime availability

- Reused existing native Node.js test harness and D1 lease design for source-level review; no new dependency.
- Bubblewrap official releases page surfaced signed v0.13.1 (2026-10-14). It remains a conditional candidate only; the runner's user/mount/PID/network namespace support is not established, and the earlier license metadata was inconclusive. Do not add or execute it until license and runner capability evidence are verified. Source: https://github.com/containers/bubblewrap/releases
- OpenHands latest surfaced signed release v1.46.0 (2026-11-25). This is an active architecture candidate, not an adopted runtime; a persistent Agent Server and isolated backend still need a free, authorized host. Source: https://github.com/OpenHands/OpenHands/releases
- No external agent framework added; no packages installed.

## Host / free infrastructure gate

Fresh SentinelX inventory:
- Free plan, one active-host slot; connected hosts: **0**.
- One enrolled host is offline (last connected 2026-11-17).
- Two enrolled hosts are user-disabled.
- No host was contacted, re-enabled or provisioned. No paid fallback.
- Thus no approved online executor host is currently available. Host 3 identity/capabilities/allowlist remain NOT VERIFIED.

## Governance and current refs

- Default remains `34e8c055d20874966382a9de1b0c4ed341a667d2`, classic protection disabled.
- Active ruleset #26550182 requires PR and review-thread resolution but 0 approving reviews and no required CI checks.
- PR #222 remains OPEN / DRAFT / UNMERGED, head `7e2426700c5971db3c2c5773c5df087eaaa2b3c5`; Pass 168 merge-result CI remains the planner-only proof, not runtime executor proof.
- PR #219 remains OPEN / DRAFT / UNMERGED; this report/checkpoint/Context Window are maintained there, not on default.
- PR #188 remains OPEN / DRAFT / UNMERGED, 437 commits; PR #218 remains OPEN / DRAFT / UNMERGED and stacked on #188. No wholesale stack integration.
- Default branch lacks approved owner /next and Gemini controller entrypoints. Issue #96 says dispatch remains disabled until source, governance, durable admission, provenance and security gates pass.
- Issue #140 remains open; its current-base admission/lease chain, trusted event provenance, hosted D1 and executor runtime qualification remain outstanding.

## Verification and metrics

- Source/tree/API reads: VERIFIED.
- Host inventory: VERIFIED, no connected host.
- Local tests: NOT RUN.
- CI rerun: NOT RUN; no code or workflow changes in this pass.
- Gemini/Claude/provider executions: NOT RUN.
- Secrets read: 0; provider calls: 0; dispatches: 0; hosted D1 writes: 0; host commands: 0; deployments/merges/production mutations: 0; paid resources: 0.
- Actual engineering time: NOT MEASURED.

## Decision and next step

Pass 169 is a **BLOCKED discovery/architecture pass**, not a failed test. Do not create a standalone deadline helper disconnected from a real executor. Next bounded work must first establish one approved, online, free executor host or an independently qualified ephemeral microVM runtime, then port the minimal executor lifecycle from candidate stack onto current default with a real callsite. Only then add delayed-start, execution-expiry, lease-loss/fencing, process-tree termination, artifact-publication race and teardown tests. Keep all dispatch paths disabled.

**Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.**

Canonical MediaHub map (separate project): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
