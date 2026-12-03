# Pass 187 — D1 schema ownership and integration conflict matrix

Date: 2026-12-03
Contour: A only
Disposition: source-level matrix VERIFIED; current-base integration NOT RUN; Contour A BLOCKED / NOT ACCEPTED.

## Frozen refs

- Cloud Pool canonical/default branch: `Основной`
- Canonical target/current default HEAD: `34e8c055d20874966382a9de1b0c4ed341a667d2` (direct Git ref read-back during this pass)
- Documentation working branch: `docs/next-agent-pool-operating-model-2026-12-01`
- Working branch HEAD before this pass: `2cfb97be0a9bbfb62c716fe08b290c6a1409fb42`; PR #219 remains OPEN / DRAFT / UNMERGED.
- MediaHub OS `main`: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`.
- No canonical code branch, D1 migration, workflow, or production resource was modified.

## Objective and method

Complete Pass 186's requested file/schema ownership matrix for PRs #111, #112, #114, #125, #188 and #218. Read:
- canonical Cloud Pool tree at 34e8c055d20874966382a9de1b0c4ed341a667d2;
- each PR's current metadata and changed-file list;
- exact branch contents for the conflicting SQL migrations, adapters, README, Wrangler config and Vitest migration loader;
- Issue #96 and Issue #140;
- the current MediaHub Bootstrap, checkpoint and Master Roadmap refs;
- current GitHub Actions runs and review submissions recorded for the candidate heads.

The canonical Cloud Pool tree contains 70 entries and does not contain `proofs/d1-ledger/`, `proofs/d1-admission/`, `.github/workflows/next-event-controller.yml`, or `.github/workflows/gemini-batch-dispatch-controller.yml`. All six candidates remain outside canonical default.

## PR ancestry and file overlap

| PR | Base SHA / ancestry | Head SHA | Changed files | Relation |
|---|---|---|---:|---|
| #111 | `Основной` @ `35208f0ef28f0ac031a7acdf35fc90ccc9b16845` | `687196738782432797bf394f1342cb9df19f478f` | 20 | Earlier D1-ledger candidate |
| #112 | same stale base | `c9a4c0ab2001f01a09632795283071c521e1c99d` | 3 | Read-only event predicate/workflow |
| #114 | same stale base | `ab9461eb84b14fe230918391d5212f19ca25592c` | 17 | Separate D1-admission package |
| #125 | stacked on #114 | `69398d497c8e9be3e9fe7241e4dc6d3bc2e4c973` | 9 | Adds Actions-context adapter to #114 |
| #188 | `Основной` @ `565404f84b6b86afb4dc2d8fa939341f42df6eca` | `78d9c64ef515e5e36520578028014414daa54fb4` | 175 | Expanded D1 ledger + read-only controller |
| #218 | stacked on #188 | `cebf5091e377fddf5243e300c892f4dcafe85810` | 32 | Lease/backend-attestation and four-agent planning overlay |

Changed-file intersections:
- #111 ↔ #188: 13 common paths. The shared migrations 0002–0005 have identical blob SHAs; migration 0001 differs because #111 constrains legacy `dsh-headless-probe`, while #188 constrains `jarvis-code-sandbox-v1`. README, package.json and worker entrypoint also differ.
- #114 ↔ #125: 5 common paths. This is an intentional parent/child stack, not two independent candidates.
- #188 ↔ #218: 7 common paths. #218 is a dependent overlay on #188 and must not be integrated without its parent.
- Other overlaps are documentation-only (Context Window), not evidence that the data models are compatible.

## D1 ownership matrix

| Concern | #111 | #112 | #114 / #125 | #188 / #218 |
|---|---|---|---|---|
| Approval ledger | `pool_approval_ledger`, legacy DSH profile | None | `pool_approval_ledger`, separate DSH-oriented schema | `pool_approval_ledger`, CODE profile; executor identity added by 0011 |
| Logical task | `pool_tasks` from migration 0003 | None | `pool_tasks` in admission package | `pool_tasks` + immutable task identity/attempt pointers |
| Approval-to-task link | `pool_task_approvals` | None | `pool_task_approvals` | `pool_task_approvals` |
| Task-ready outbox | `pool_task_delivery_outbox` after migration 0003 | None | `pool_task_outbox` with `task_key` and `pool.task.ready` | `pool_task_delivery_outbox` is canonical; `pool_task_outbox` is retired legacy |
| Admission receipt | No source-comment receipt in original #111 slice | In-memory event decision only | `pool_admission_receipts`, keyed by source comment | `pool_admissions`, `pool_admission_commit_receipts`, then `pool_source_comment_receipts` |
| Route qualification | Not in original #111 slice | None | Not present in #114 migration | `pool_route_qualifications` and SQL evidence guards in 0012–0013 |
| Attempts / events | Initial immutable-attempt chain | None | No durable immutable attempt/lease lifecycle | `pool_attempts`, `pool_attempt_events` |
| Lease / fencing / recovery | Early claim tables; not the final executor lease chain | None | Not implemented in this package | Migrations 0014–0015; lease/backend admission adapter further hardened in #218 |
| Source event/controller | None | Pure read-only `issue_comment` predicate; no storage or dispatch | #125 maps runner-provided Actions fields to #114 adapter | #188 has a read-only collector/controller candidate; not on default and still security-gated |

## Verified incompatibilities

### 1. Same table name, incompatible outbox contract — BLOCKING

PR #114 migration `proofs/d1-admission/migrations/0001_atomic_next_admission.sql` creates `pool_task_outbox` with `task_key`, event type `pool.task.ready`, and task-level uniqueness. PR #125 replay readback queries this table by `task_key`.

The #188 D1 lineage creates a different `pool_task_outbox` in migration 0002 with `approval_id`, event type `pool.task.claimed`, and no `task_key` column. Migration 0003 creates the actual task-keyed `pool_task_delivery_outbox` using `pool.task.ready`. Migration 0016 adds INSERT/UPDATE/DELETE denial triggers to the legacy `pool_task_outbox` and `pool_task_claims` tables.

Therefore #125's query against `pool_task_outbox(task_key)` cannot operate on the #188 schema; even an adjusted query name is insufficient without rewriting and testing the adapter against `pool_task_delivery_outbox`. This is a semantic and SQL-shape conflict, not just a migration filename collision.

### 2. Duplicate approval and task schemas — BLOCKING

Both #114 and #188 define `pool_approval_ledger`, `pool_tasks` and `pool_task_approvals`, but their migration-0001 schemas and subsequent evolution differ. In #114, `task_key` is embedded in the approval row from the start; in #188, logical task identity is introduced by migration 0003. #111's migration 0001 also differs from #188 at the profile constraint.

Do not combine both migration directories or assume `CREATE TABLE IF NOT EXISTS` would reconcile columns, constraints, triggers or lifecycle semantics.

### 3. Receipt model duplication — BLOCKING

#114 uses `pool_admission_receipts` keyed by `source_comment_id`. The #188 chain instead separates `pool_admissions`, `pool_admission_commit_receipts` and `pool_source_comment_receipts`, with the source-comment receipt binding to the CODE approval, current attempt, qualification, task-ready outbox and commit receipt. These are not table-name aliases and must not become parallel idempotency authorities.

### 4. Executor profile and lease coverage

#114's adapter accepts only `dsh-headless-probe`. Issue #140 explicitly retires that profile from the canonical path and calls for the frozen `jarvis-code-sandbox-v1` CODE profile. #188 migration 0001 enforces the CODE profile; migration 0011 adds immutable executor identity. #114 has no equivalent immutable attempt, lease-generation, fencing or indeterminate-reconciliation chain.

### 5. Controller naming and authority mismatch

#112 adds `.github/workflows/next-event-controller-readonly.yml` and a pure evaluator that returns `READ_ONLY_NO_DISPATCH`; it has no durable receipt, lock, D1 transaction or replay store.

#125's Actions adapter hardcodes a different future workflow ref: `cloud-pool-next-controller.yml`. #188's candidate workflow path is `next-event-controller.yml`. They are three different workflow identities and cannot be composed by assuming they are the same controller. None exists in canonical default. The #188 issue_comment trigger retains the recorded Zizmor HIGH `dangerous-triggers` blocker; no trigger or dispatch is authorized by this pass.

## Candidate disposition

1. **Preferred schema lineage for a future single current-base proof:** #188 D1 ledger migrations 0001–0018, with #218 treated only as its dependent code/test overlay. This line is the only reviewed candidate in this matrix that contains the CODE profile, executor binding, route qualification, immutable attempts, fenced leases, reconciliation, task-delivery outbox and API-attested source-comment receipts.
2. **Do not integrate #111 independently.** It shares 13 paths with #188 and is an earlier D1-ledger lineage; preserve it as historical evidence/reference.
3. **Do not port #114/#125 into the selected ledger.** Their duplicate tables and `pool_task_outbox` contract conflict with the #188 schema; their DSH profile is retired. Do not preserve a second admission ledger.
4. **Do not treat #112 as a controller.** Its event predicate can remain a read-only reference/test candidate, but it does not provide durable admission or execution authority.
5. **Do not merge #188 or #218 as they stand.** #188 is based on stale default SHA `565404f...`; #218 is stacked on #188. Both remain open/draft, with zero formal reviews. The issue_comment HIGH finding remains an activation/security blocker.

This is an integration preference, not approval, qualification or merge authorization.

## Migration/test inventory drift in the selected candidate

- The #188 branch contains migrations 0001–0018, including `0018_api_attested_source_comment_receipts.sql`.
- `vitest.config.ts` loads migrations with `readD1Migrations(.../migrations)`; `apply-migrations.ts` applies `TEST_MIGRATIONS`. The upgrade test applies `migrations.slice(10)`, which structurally selects the tail after 0001–0010, including 0018 if the discovered migration list contains all 18 files.
- Documentation is stale: the #188 README describes ordinary/upgrade application only through 0017, and the upgrade test's suite title still says 0011–0015; a comment says “four forward migrations” even though the branch contains 0011–0018. Update these labels and assert the discovered migration list is exactly the expected numbered set in the clean-base port.
- The source-level loader shape is verified; the resulting test execution and exact final-head CI are NOT RUN in this pass.

## Test environment and Reuse First

- #114 and #188 use separate local test package names/binding configs, synthetic all-zero D1 IDs, Workers Vitest/Miniflare local databases, and no hosted D1 proof. There is no evidence that the two proof packages currently share a live database. The conflict described above is the incompatibility that would occur if their schemas/adapters were combined into one canonical D1 backend.
- REUSE: existing Cloudflare Workers Vitest integration, `readD1Migrations`, `applyD1Migrations`, Miniflare/workerd D1, Node test tooling and repository Pool Contract validator. The two packages already pin the same `@cloudflare/vitest-plugin@1.4.7` and `vitest@4.1.12`.
- BUILD: no new component in this pass. New dependencies: 0.
- Official D1 migration docs require versioned/sequential SQL migration files and track applied migrations in `d1_migrations`: https://developers.cloudflare.com/d1/reference/migrations/
- D1's `batch()` runs dependent statements in one SQLite transaction; a zero-row guarded UPDATE still succeeds unless the application/schema checks it explicitly: https://developers.cloudflare.com/d1/worker-api/d1-database/
- Technology watch disposition: no new ORM, migration framework or D1 abstraction adopted. Existing D1-native SQL and Workers Vitest remain the lower-complexity path; no measurable performance claim is made.

## Exact-head CI and governance evidence

Historical successful runs on the recorded candidate heads:
- #111: Pool Contract `43881396272`; Isolated D1 Ledger `43881396386`.
- #112: Read-only Controller `43882090833`; Pool Contract `43882090867`.
- #114: D1 Atomic Admission `43935827714`; Pool Contract `43935827741`.
- #125: D1 GitHub Actions Context `44265881516`.
- #188: Pool Contract `46502758854`; Isolated D1 Ledger `46502758901`.
- #218: Isolated D1 Ledger `46755599779`; Pool Contract `46755599790`.

All six candidate PRs returned zero formal review submissions. Active ruleset #26550182 protects `refs/heads/Основной`, requires PR and review-thread resolution, but currently requires zero approving reviews and no required status contexts; there are no bypass actors. These branch-specific CI results do not demonstrate integrated current-default behavior, live webhook authenticity, hosted D1, worker execution, quota routing or acceptance.

## Verification boundaries

- Source/file/schema/ancestry matrix: VERIFIED by GitHub read-back.
- Exact final-head tests in this pass: NOT RUN (read-only source/documentation pass).
- Current-base D1 migration integration: NOT RUN.
- Hosted D1, live webhook signature verification, runtime admission, executor launch, lease/recovery under runner loss, model route/quota, Web Console: NOT VERIFIED.
- Gemini Agents 1–4: NOT RUN; approved Cloud Pool Gemini controller absent from canonical default.
- Claude Code: NOT RUN.
- No secrets or variable values read; no provider call; no D1 write; no workflow dispatch; no merge, deployment, production mutation or paid resource.

## Next bounded mission

Create one clean current-default branch from `34e8c055d20874966382a9de1b0c4ed341a667d2` and port only the selected #188/#218 D1 ledger schema + source/test slice (not the stale full PR stack or controller trigger). Acceptance for that pass: one migration directory and one receipt/outbox authority; migration manifest explicitly covers 0001–0018; upgrade fixture proves 0011–0018 against a schema-0010 fixture; all D1 and Pool Contract tests pass on exact final head; all code paths keep `dispatch:false` and `executionAuthorized:false`; no secrets, hosted D1, dispatch, deployment or merge. Keep the Zizmor HIGH/controller security gate separate and closed.

Report: `docs/reports/2026-12-03-pass187-d1-schema-ownership-conflict-matrix.md`
Checkpoint: `docs/checkpoints/2026-12-03-pass187-d1-schema-ownership-conflict-matrix.md`
Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
