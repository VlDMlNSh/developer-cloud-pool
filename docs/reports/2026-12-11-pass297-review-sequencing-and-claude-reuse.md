# Pass 297 — owner-directed review sequencing and Claude Code Reuse First

Date: 2026-12-11

## Status

- Owner decision recorded: external independent review is not a blocker to continued development or the first controlled Cloud Pool preview.
- Internal Cloud Pool self-review is deferred until after the controlled preview is operational and remains a required gate before final Contour A ACCEPTED.
- Current canonical default Основной: c0ab6a2e610901e3f070c59e895897416416c9a1.
- PR #248 code candidate: c0d5c67b0041b7cdc57d1208968ee70da046e310, OPEN / DRAFT / UNMERGED.
- Exact-head CI #48735643817 on PR #248 remains SUCCESS.
- No implementation source changed in Pass 297. No secrets, provider calls, dispatch, D1 hosted writes, merge or deployment.

## Scope

1. Reconcile current Cloud Pool repository/issue/PR status.
2. Record the owner-directed post-launch internal-review sequence.
3. Perform Reuse First assessment for the owner-approved Claude Code → FCC → ECC executor design.
4. Identify next current-base engineering step without invoking a reviewer or enabling dispatch.

## Owner decision and revised sequencing

External/human independent review is not required as a prerequisite to development or the first controlled preview launch. No future pass should request, wait for or spend time searching for an external reviewer.

The Cloud Pool will perform the independent review itself after its first controlled owner-authenticated preview is operational. The reviewer must be a separate ephemeral job/worktree and fresh model context, have read-only permissions, inspect an exact immutable SHA and produce a provenance-backed report. It must not be the same implementation run or share its mutable workspace/context. The reviewer has no write, merge, dispatch or deployment authority.

The first preview can be observer/read-only, with dispatch=false and executionAuthorized=false. This is not final acceptance. The internal reviewer capability and its exact-SHA output remain part of the acceptance proof required before Contour A can be labelled ACCEPTED.

This sequencing is recorded in:
- Internal review contract: docs/architecture/CLOUD-POOL-INTERNAL-REVIEW-AFTER-LAUNCH.md
- Issue #172: https://github.com/VlDMlNSh/developer-cloud-pool/issues/172
- Issue #239: https://github.com/VlDMlNSh/developer-cloud-pool/issues/239
- Issue #140: https://github.com/VlDMlNSh/developer-cloud-pool/issues/140

## Reuse First results

### ECC — REUSE selectively

- Repository: https://github.com/affaan-m/ECC
- License: MIT.
- Reviewed commit: 4adeee6732a12d1540f49a4d50a38ce8c97f9a53.
- Plugin version: 2.2.3; plugin manifest blob e2cdceb4120a5b8db969cc66dc2b6f74a96a3c33.
- Security policy supports 2.x and 1.10.x; it explicitly treats hooks/MCP/command/install surfaces as security concerns.
- Use only a pinned, selected subset of skills/agents; disable hooks initially or run only a reviewed minimal profile; do not bulk-install MCP servers or broad filesystem/shell capabilities.
- Runtime installation and compatibility: NOT RUN.

### FCC — ADAPT / CANDIDATE ONLY, NOT QUALIFIED

- Current upstream candidate: https://github.com/free-claude-code-app/free-claude-code
- License checked from LICENSE blob 45602e38741f5a8bce26be25fb43663a8dfd25d3: AGPL-3.0-only.
- Reviewed commit: 5177a32e2c91f9ca4ec4ac0676313beeb9ad9c1e.
- README describes automatic model/provider fallback and automatic multi-API-key fallback; provider free-tier limits are provider-controlled and may change.
- Repo created 2026-11-29; no SECURITY.md was present in the inspected recursive tree.
- The similarly named data-path-9/FCC is a fork of an older parent, not the current upstream candidate; do not use it as the upstream pin.
- Hard gates before adoption: prove single provider/account/quota-domain identity, one configured key, no multi-key/model/provider fallback, paid fallback disabled, loopback-only proxy, task-scoped secret injection and no credential persistence/logging. Verify actual provider terms and account quota separately. Review AGPL obligations before integrating into a hosted service.
- Safe single-route configuration is NOT VERIFIED. No install or provider call was made.

### Claude Code

- Remains the owner-approved primary engineering harness.
- It is not installed or authenticated on a qualified Cloud Pool runner in this pass.
- FCC does not itself authorize provider account usage; ECC does not provide worker isolation, task authority or durable state.
- No provider credentials or secret values were accessed.

## Current engineering path

The canonical README says general-purpose execution/checkpoint-resume is NOT IMPLEMENTED. The canonical Pool Supervisor workflow is heartbeat-only retired dispatch; the canonical Pool Worker explicitly refuses legacy DSH execution. Current main contains no production D1/controller/lease integration.

PR #188 and the stacked D1/controller/lease candidates #181, #215, #217 and #218 are OPEN/DRAFT and target old stacked branches; #215 and #217 are reported non-mergeable. Prior CI proofs are synthetic/local and do not establish current-default integration.

Next pass should inventory exact ancestry and file/migration overlap of these branches against current canonical SHA, then create one clean current-base D1/controller/lease proof branch. Keep dispatch and execution authorization false.

## Governance and metrics

- External independent reviewer requested/waited on in this pass: 0.
- Internal reviewer workflow implemented: 0; still planned for after controlled preview.
- Code source files changed: 0.
- Documentation files changed: 4.
- New dependencies installed: 0.
- Provider calls: 0.
- Secret values read: 0.
- D1 hosted writes: 0.
- Dispatch/executor launches: 0.
- Merge/deployment: 0.
- Engineering time: not instrumented.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Canonical MediaHub map

https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
