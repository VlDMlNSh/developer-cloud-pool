# Pass 315 — canonical runtime and durable lifecycle reconciliation

Date: 2026-12-12
Status: VERIFIED (read-only reconciliation); Contour A remains BLOCKED / NOT ACCEPTED.
Target default SHA: `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`
Working branch base: `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`
No runtime code, schema, deployment, provider call, dispatch, or secret access was performed.

## Executive result

The prior pass's proposed next step, “runner-loss recovery”, cannot safely be implemented as a small isolated patch against the current default branch. The current default tree contains only a fail-closed heartbeat supervisor and a retired worker guard. It does not contain the D1 ledger package, production task scheduler, lease adapter, or durable worker runtime. The lease/attempt code exists only in older, open draft PRs and isolated proof branches. A direct transplant would risk introducing a second ledger or incompatible migration lineage.

Cloudflare account inventory was read without inspecting credentials:
- One account is visible to the connected Cloudflare integration.
- D1 database `developer-cloud-pool-preview` exists, created 2026-12-06; API reports zero tables and 40,960 bytes.
- No Worker scripts are deployed in that account.
- No Durable Object namespaces are present.
- Account plan and actual remaining free-tier quotas were not verified.
- No database writes, schema changes, deployments, or resource creation occurred.

This establishes that the existing Cloudflare D1 preview resource is provisioned but empty; it is not an operational queue or durable scheduler.

## Canonical GitHub state

- Default branch: `Основной`.
- Current default HEAD: `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`.
- Latest default commit: `docs(pass310): record documentation PR merge blocker`.
- Open PR #255: draft, base SHA `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`, head `231caa7ae67b3fe5d06e2100307c35c5212b5dd2`.
- PR #255 checks on its head: FCC Claude Launcher Mock Provider Integration run `48954399154` SUCCESS; Pool Contract Validation run `48954399142` SUCCESS.
- PR #255 formal reviews: 0. No merge or deployment.
- PR #254 remains open/draft and is a separate documentation recovery change.
- Active ruleset `26550182`: PR required, deletion and non-fast-forward blocked, review-thread resolution required, zero required approvals, no bypass actors. The branch API reports `protected=false`; ruleset enforcement is the relevant protection evidence.
- Context Window on default branch has blob `a152cc900a59f43c5acc93db49289e1a51c38658` and says last refreshed 2026-11-08. It is materially stale.

## Relevant implementation reconciliation

### Current default branch

- `scripts/pool-supervisor.mjs`: heartbeat-only. If `POOL_DISPATCH_ENABLED=true`, it exits non-zero with a permanent legacy-dispatch-retired message.
- `.github/workflows/pool-supervisor.yml`: scheduled read-only heartbeat, contents:read.
- `.github/workflows/pool-worker.yml`: inert legacy worker guard; no task execution.
- Repository tree at target SHA contains no `proofs/d1-ledger`, no current D1 scheduler package, and no active durable worker.

### Older candidate proofs

- PR #163: authenticated attempt-lease adapter, head `83b8e9d3b0bdeeb201e24a7a9d2fe042fb00694a`, stacked on PR #161's old branch; adds `proofs/d1-ledger/src/acquire-attempt-lease.mjs` and tests.
- PR #164: validation PR for #163; its historical checks `44718354072` and `44718354234` succeeded, but they are not current-default-base qualification.
- Issue #140 records the intended single canonical `proofs/d1-ledger` lineage and explicitly rejects duplicate/competing ledger/outbox migration paths. It also requires no dispatch and no execution authorization.
- Issue #172 is the current Claude executor/zero-loss lifecycle tracking issue. Owner's sequencing decision defers internal independent review until an authenticated read-only preview is operational; it does not waive independent qualification before final ACCEPTED.

### Pass 306 executor slice

PR #255 demonstrates a pinned official Claude Code CLI invoking the real FCC launcher against a local mock provider. It does not demonstrate a live provider call, a real provider account/quota, D1 admission, a persistent workspace, or runner-loss recovery.

## Reuse-first decision

- **ADAPT:** use the existing isolated D1 ledger design and its conditional lease/fencing/attempt concepts as source material, but transplant only after a complete migration/schema/trigger ancestry reconciliation onto a clean branch based on the current default SHA.
- **REUSE:** retain the existing Cloudflare D1 preview database as the intended non-production proof resource only after confirming account plan, free quotas, retention, and schema ownership.
- **NOT SELECTED:** Durable Objects as a replacement global queue. No DO namespace is deployed, and the repository already has a D1 relational-ledger design. DO may later be appropriate for per-task coordination or live sessions, but adding it now would create a second coordination model without a demonstrated need.
- **BUILD:** only the missing current-base integration, trusted runtime binding, and crash/recovery qualification; do not build a parallel ledger or custom queue framework.

## Technology and OSS watch

Cloudflare D1 remains the existing architectural choice for relational task/admission/attempt state. Durable Objects are a complementary coordination primitive, not a reason to replace the D1 ledger. No new OSS dependency was added. A broad framework adoption (e.g. workflow engine) is deferred until the current D1 lineage is reconciled and a minimal end-to-end proof demonstrates a concrete gap that cannot be met by existing primitives.

## Security and governance

- No secret values were read or emitted.
- No account credentials were tested.
- No provider/model API calls were made.
- No Gemini controller dispatch was attempted; agent runs are NOT RUN.
- No live task dispatch or execution authorization occurred.
- No hosted D1 writes, deployment, production mutation, merge, or paid fallback occurred.
- Exact free-plan eligibility and quota headroom: NOT VERIFIED.
- Independent review: NOT RUN, per owner sequencing; it remains a final qualification requirement after preview.

## Critical-path decision

Do not attempt to patch “recovery” into the current heartbeat-only supervisor. The next implementation unit is a single clean-base D1 ledger integration branch that:
1. freezes the current default SHA;
2. maps all candidate migration IDs, triggers, table keys and adapter dependencies from PR #67/#72 lineage and later lease work;
3. chooses one canonical migration chain and one task/outbox authority;
4. ports only compatible lease/attempt logic;
5. adds trusted-clock, lease-expiry, monotonic-fencing, stale-worker and crash-recovery tests;
6. retains `dispatch=false` and `executionAuthorized=false`;
7. runs exact-head Workers/D1 and Pool Contract CI;
8. does not provision/write hosted D1 or deploy until the separately documented authorization and gates are satisfied.

## Metrics

- Current canonical qualified executors: 0 demonstrated as a live provider-backed task executor.
- Mock-path CI: 2/2 SUCCESS on PR #255 head.
- Durable recovery E2E: NOT RUN.
- Deployed Worker scripts: 0.
- Deployed Durable Object namespaces: 0.
- D1 preview tables: 0.
- Formal PR #255 approvals: 0.
- Active runtime dispatch: disabled/retired on canonical branch.
- Measured engineering time: NOT MEASURED.
- Estimated remaining time: NOT ESTIMATED in this pass; dependencies and scope must be frozen before a defensible estimate.

## Evidence

- Default branch: https://github.com/VlDMlNSh/developer-cloud-pool/tree/Основной
- Context Window: https://github.com/VlDMlNSh/developer-cloud-pool/blob/Основной/docs/context/GITHUB-CONTEXT-WINDOW.md
- PR #255: https://github.com/VlDMlNSh/developer-cloud-pool/pull/255
- PR #254: https://github.com/VlDMlNSh/developer-cloud-pool/pull/254
- PR #163: https://github.com/VlDMlNSh/developer-cloud-pool/pull/163
- PR #164: https://github.com/VlDMlNSh/developer-cloud-pool/pull/164
- Issue #140: https://github.com/VlDMlNSh/developer-cloud-pool/issues/140
- Issue #172: https://github.com/VlDMlNSh/developer-cloud-pool/issues/172
- Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md

## Status

This report records a read-only reconciliation, not implementation or qualification. Contour A remains BLOCKED / NOT ACCEPTED. Contour B remains BLOCKED.


## Documentation PR validation boundary

- Documentation PR: #256, draft, base `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`, current head before this clarification `b5caa201a4cb9b932c7ce6698abd4cda81e5cbff`.
- Read-back confirms exactly three changed files: this report, the Pass 315 checkpoint, and the append-only Context Window update.
- Formal reviews: 0; review threads: 0.
- Exact-head Actions query returned zero check runs and zero commit statuses. Pool Contract Validation is path-filtered to workflow files, scripts, and one named historical report; this documentation-only PR does not match those paths. CI is therefore NOT RUN / NOT REQUIRED for the docs-only change, not PASS.
- PR is open/draft and unmerged. No attempt was made to force unrelated CI or alter workflow triggers.
