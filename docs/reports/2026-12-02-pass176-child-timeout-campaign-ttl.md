# Pass 176 — child timeout budget clipped to campaign TTL (2026-12-02)

## Status
- Contract source/test change: SUCCEEDED.
- Read-back of both changed files: VERIFIED.
- Exact-head Pool Contract Validation: SUCCESS.
- Exact-head Isolated D1 Ledger Proof: SUCCESS.
- Runtime timeout enforcement / worker cancellation: NOT VERIFIED; this pass changes the planning contract only.
- Independent review: NOT RUN. PR #218 remains OPEN / DRAFT / UNMERGED.
- Contour A NOT ACCEPTED; Contour B BLOCKED.

## Frozen inputs and target
- Cloud Pool default branch: Основной.
- Canonical/default HEAD: 34e8c055d20874966382a9de1b0c4ed341a667d2.
- Working branch: integration/pass155-161-verifier-controller-2026-12-01.
- PR #218 base: PR #188 head 78d9c64ef515e5e36520578028014414daa54fb4 (stale/stacked; not current default).
- Pre-change PR #218 head: 2d1d2fb30a7cc1eec87c8dcd4d90892cd8c13608.
- Final tested PR head: 594934aa3dc89dad3bf8a4665bd0b60a5ff989ff.
- Source blob: 37baf8841c6d69f476c3f04623f82230864bb639.
- Test blob: 91df3168ffaa2863055d5ec6754f02a9a707fffd.

## Defect and implementation
- Before change, the four-agent planner clipped deadlineAt to campaignExpiresAt but left budget.timeoutSeconds at the configured value. Example: 1,800-second timeout with only 600 seconds remaining produced a 1,800-second budget and a 600-second deadline.
- Planner now calculates remainingCampaignSeconds from campaign expiry minus start, rejects remaining TTL below the existing 60-second minimum, and sets effectiveChildTimeoutSeconds to min(configured timeout, remaining campaign TTL). Each child budget.timeoutSeconds and deadlineAt now agree at whole-second precision.
- Tests now cover 600-second clipping for every child, rejection below 60 seconds, and preservation of the 1,800-second configured timeout when enough campaign TTL remains.
- Dispatch and executionAuthorized remain false. No provider, GitHub dispatch, secret, credential, hosted D1 write, deployment or production operation was invoked.
- Important limitation: this is a plan-contract correction only. It does not prove that a future runtime maps timeoutSeconds into GitHub Actions timeout-minutes or cancels an already-running worker at the deadline. That runtime enforcement remains a separate qualification requirement.

## Exact-head CI evidence
- Pool Contract Validation run 46755359166, job 143029297393: SUCCESS on exact PR HEAD 594934aa3dc89dad3bf8a4665bd0b60a5ff989ff. Four-agent wave contract suite: 12/12; all invoked test groups reported zero failures; POOL_CONTRACT_VALIDATION=PASS; worker import graph PASS; container boundary probe PASS; Docker sandbox smoke PASS.
- Isolated D1 Ledger Proof run 46755359265, job 143029297441: SUCCESS on the same exact PR HEAD; 9/9 test files and 145/145 tests, including lease-fencing 25/25.
- Zizmor v1.33.1 remains advisory and reports 7 findings: 5 suppressed, 1 LOW, 1 HIGH dangerous-triggers at .github/workflows/next-event-controller.yml:4 (`issue_comment`). CI green does not close this HIGH finding.
- Exact-head PR checks completed SUCCESS. No formal reviews recorded for PR #218.

## Reuse First
- Reused the existing pure four-agent wave planner, existing campaign TTL and child timeout constants, Node built-in Date arithmetic and node:test. New dependencies: 0. No new OSS component was required for this bounded contract correction.
- No performance baseline or throughput change was measured.

## Governance and remaining blockers
- PR #218 remains OPEN/DRAFT/UNMERGED and is stacked on PR #188, whose base is not the current default SHA. This pass does not reconcile the stack onto current default.
- Zizmor HIGH dangerous-triggers remains an activation blocker; independent security review remains NOT RUN.
- Default branch still has no qualified Cloud Pool owner /next controller workflow; Issue #96 dispatch remains disabled.
- Four-agent plan is not a provider runtime. Gemini account identity/quota isolation, approved controller, durable admission/leases, artifact provenance and runtime timeout enforcement remain NOT VERIFIED.
- No secrets read, provider calls, dispatch, merge, deployment, production mutation or paid resources.

## Metrics
- Actual engineering time: NOT MEASURED.
- New dependencies: 0.
- New tests: 2; four-agent suite 12/12 passed.
- Exact-head workflows: 2 SUCCESS.
- Qualified executors added: 0.
- Security findings closed: 0.

## Next mission
Reconcile the owner /next controller stack onto the current default under Issue #140 using a file-overlap and migration-ownership map. Preserve one D1 admission/receipt/lease authority path; do not wholesale import PR #188/#218. In parallel, remediate or independently disposition the HIGH dangerous-triggers finding before any trigger activation. Keep dispatch disabled.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
