# Pass 297 checkpoint — post-launch internal review and Claude Code Reuse First

Date: 2026-12-11

## Owner decision

Do not make an external/human independent reviewer a precondition for ongoing work or the first controlled preview. Do not spend future /next passes requesting or waiting for one.

After an owner-authenticated, read-only/observer preview of Cloud Pool is operational, the Pool must run a separate internal reviewer job on immutable target SHAs. The reviewer uses a fresh ephemeral runner/worktree and fresh context, read-only repo permissions, bounded inputs, no writer scratch/session, no secrets and no dispatch/merge/deploy authority. It stores a provenance-backed result. This remains required before final Contour A ACCEPTED.

Initial preview remains dispatch-disabled: dispatch=false and executionAuthorized=false. Full dispatch still awaits admission, lease/fencing, worker identity, deadline, checkpoint/recovery, artifact provenance and quota/isolation qualification.

## Current refs

- Cloud Pool canonical Основной: c0ab6a2e610901e3f070c59e895897416416c9a1.
- PR #248: c0d5c67b0041b7cdc57d1208968ee70da046e310, OPEN / DRAFT / UNMERGED.
- PR #243: cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23, OPEN / DRAFT / UNMERGED.
- PR #248 exact-head CI: run 48735643817 SUCCESS.
- Issue #239 remains OPEN.
- Issue #172 remains OPEN.
- Issue #140 remains OPEN.

## Reuse First

- ECC: MIT, repo affaan-m/ECC, plugin 2.2.3, source commit 4adeee6732a12d1540f49a4d50a38ce8c97f9a53. REUSE selected skills/agents only; pin source and review hook/MCP surfaces. Do not blanket-enable default standard hooks.
- FCC: free-claude-code-app/free-claude-code, source commit 5177a32e2c91f9ca4ec4ac0676313beeb9ad9c1e, LICENSE AGPL-3.0-only. ADAPT candidate only; model/provider and multi-key fallback features must be positively disabled/tested; one account/quota domain per run; no paid fallback; secret values remain in task-scoped GitHub secrets and never persisted. No SECURITY.md found in scanned tree. NOT QUALIFIED; not installed.
- Do not use the data-path-9/FCC fork as the upstream pin.

## Critical path

Canonical Pool Supervisor is heartbeat-only and legacy Pool Worker refuses DSH execution. General task execution and durable checkpoint/resume are not implemented. Existing D1/controller/lease PR candidates #188/#181/#215/#217/#218 are on old stacked bases. Next: map ancestry/file/migration overlap versus current canonical SHA, then integrate one current-base D1 admission/controller/lease proof path with adversarial local tests. Keep dispatch disabled.

## Pass 297 scope/result

- Documentation/reuse/governance pass only; no production code edits.
- External review blockers removed from active development sequencing.
- Initial preview/self-review sequence and precise internal reviewer isolation contract recorded.
- ECC/FCC Reuse First result recorded.
- Next step is current-base D1/controller/lease reconciliation.

Status: Pass 297 documentation VERIFIED by read-back. Contour A remains BLOCKED / NOT ACCEPTED. Contour B remains BLOCKED.

Canonical MediaHub map:
https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
