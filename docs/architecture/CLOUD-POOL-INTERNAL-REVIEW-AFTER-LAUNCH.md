# Cloud Pool Internal Independent Review — Post-Launch Contract

Date: 2026-12-11
Status: OWNER-DIRECTED SEQUENCING DECISION / DESIGN CONTRACT
Contour: A only

## 1. Owner decision

External or human independent review is not a prerequisite for continued development or the first controlled Cloud Pool preview. Future engineering passes must not spend time requesting or waiting for an external reviewer.

The Cloud Pool is expected to perform its own independent review after its first controlled, owner-authenticated preview is operational. This defers review; it does not waive it. Full Contour A ACCEPTED is not claimed until the internal independent-review capability itself is qualified and has reviewed the exact final candidate SHA.

## 2. Launch sequence

### Stage 0 — implementation and automated verification

Continue coding, exact-head CI, adversarial tests, static analysis, dependency and supply-chain checks, provenance and governance work. External review is not a blocker to this stage.

### Stage 1 — controlled preview

The first preview may launch with:
- Owner-authenticated UI and API.
- Read-only or observer functionality.
- Durable task and audit state where already qualified.
- No production mutation.
- Dispatch and execution authorization disabled: dispatch=false and executionAuthorized=false.
- No unqualified provider credentials, paid fallback, or cross-account credential sharing.

This is a preview launch, not full Contour A acceptance and not permission to execute arbitrary user tasks.

### Stage 2 — Cloud Pool internal reviewer

After Stage 1 is operational, the Pool starts a dedicated reviewer job on an ephemeral runner. It receives:
- Immutable repository ID, PR/task ID and exact 40-character target SHA.
- Exact diff, acceptance contract and relevant CI/test/provenance evidence.
- Bounded read-only capability manifest and explicit review rubric.

It does not receive:
- Implementer's private session, scratchpad, unrecorded findings or mutable worktree.
- Write-capable repository credentials.
- Provider secret values or unrelated account credentials.
- Dispatch, merge, deploy, production or credential-management authority.

The reviewer runs in a separate workflow/job identity, fresh ephemeral workspace and fresh model context. It may not read or write the implementer's workspace. Prefer a separately qualified model route/quota domain from the implementation route; account and quota identities must be explicit. If route separation is unavailable, the run is an internal second-pass review, not yet proven independent.

### Stage 3 — review result and remediation

The reviewer publishes an immutable evidence bundle containing:
- Reviewer run ID and job ID.
- Reviewer role/version and model/provider route identifiers.
- Repository and exact target SHA.
- Diff digest and acceptance-contract digest.
- Test/CI run references and artifact digests.
- Findings with severity, affected path/line and reproducible rationale.
- Verdict: CLEAR, FINDINGS, or INCONCLUSIVE.
- Timestamp and provenance metadata.

The reviewer is read-only. It cannot approve or merge its own target, enable dispatch, alter quotas, or deploy. Findings return to the implementation queue. Any source change creates a new SHA and requires a fresh review run.

## 3. What remains a gate

- External independent review: DEFERRED; not required before the controlled preview.
- Internal reviewer capability: REQUIRED after preview and before final Contour A ACCEPTED.
- Dispatch enablement: remains fail-closed until D1 admission, trusted executor identity, lease/fencing, deadline, durable checkpoint, artifact provenance, quota isolation and recovery are qualified.
- Full ACCEPTED: still requires responsive UI, working routing/executors, persistence/recovery, quotas, isolation, audit, security/governance evidence and successful internal independent review.

This sequence does not permit production deployment or external side effects without the separate owner authorization already required by project policy.

## 4. Reuse First — Claude Code / FCC / ECC

### ECC

- Upstream: https://github.com/affaan-m/ECC
- License: MIT.
- Reviewed source commit: 4adeee6732a12d1540f49a4d50a38ce8c97f9a53.
- Reviewed plugin manifest: version 2.2.3, blob e2cdceb4120a5b8db969cc66dc2b6f74a96a3c33.
- Security policy supports 2.x and 1.10.x and treats hooks, MCP, rules, commands and install/release automation as security surfaces.
- Plugin manifest defaults hooks on and hook profile to standard; its MCP server object is empty in the inspected manifest.
- Decision: REUSE selectively. Pin exact source/tag; select only required skills/agents. Do not bulk-install every hook/MCP/command. Start with hooks disabled or a reviewed minimal profile, and keep MCP disabled unless a task contract requires a specific server.

### FCC

- Current upstream candidate: https://github.com/free-claude-code-app/free-claude-code
- Reviewed source commit: 5177a32e2c91f9ca4ec4ac0676313beeb9ad9c1e.
- License file explicitly states AGPL-3.0-only.
- README describes multiple coding harnesses, dozens of providers, configurable model/provider fallback, automatic retries/rate limits/concurrency and automatic multi-API-key fallback. It also says free-tier availability and limits are controlled by each provider and may change.
- Repository was created 2026-11-29; the inspected main commit is also dated 2026-11-29. No SECURITY.md appeared in the inspected recursive tree.
- The separate data-path-9/FCC repository is a fork of the older Alishahryar1/free-claude-code repository, not the current upstream candidate; do not pin that fork.
- Decision: ADAPT / CANDIDATE ONLY — NOT QUALIFIED. Do not deploy it or configure keys yet. Before adoption, prove by tests that one runner uses one explicitly identified provider account/quota domain, one key only, no multi-key or model/provider fallback, no paid fallback, loopback-only proxy binding, task-scoped secret injection, no secret persistence and no credential-bearing logs. Provider terms/free quota must be established per provider and account; FCC's aggregate free-token claim is not evidence that a specific account has usable free quota.
- If multi-key or cross-provider fallback cannot be positively disabled and tested, do not use FCC as a live model router; implement a thin allowlisted single-route adapter and keep FCC as a research candidate. AGPL-3.0-only obligations must be assessed before shipping it as part of the hosted service.

### Claude Code runtime

- Claude Code remains the primary engineering harness in the owner-approved Issue #172 design.
- FCC is only a potential model/API compatibility layer; it does not grant Claude Code authentication, GitHub permissions, or a provider quota.
- ECC is a workflow/skills/plugin layer; it does not provide the worker sandbox, scheduler, task authority or durable state.
- All three components remain uninstalled and unqualified in the Cloud Pool runtime. No provider calls or secret reads occurred in this pass.

## 5. Immediate engineering critical path

The canonical README and current default-branch supervisor/worker workflows show the legacy DSH dispatch path is retired and the worker fails closed. The issue #140 contract and existing PR candidates contain D1 admission, controller and lease/fencing work, but those candidates are on old stacked bases.

Next code pass:
1. Freeze the current canonical SHA.
2. Map ancestry and file/migration overlap across PR #188, #181, #215, #217 and #218 against current Основной.
3. Select one canonical D1/controller/lease implementation path; do not merge parallel ledgers or old workflow stacks wholesale.
4. Create one fresh current-base integration branch and add adversarial local Workers/D1 tests.
5. Preserve dispatch=false and executionAuthorized=false until the proof chain is qualified.

## 6. Safety and evidence boundary

This document is a sequencing/reuse decision, not an implementation, dispatch authorization, provider qualification, production deployment or acceptance. No secrets, provider calls, dispatch, D1 hosted writes, merge or deployment occurred in this pass.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
