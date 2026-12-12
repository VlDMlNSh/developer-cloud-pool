# Pass 327 — D1 checkpoint metadata adapter

Date: 2026-12-12 UTC

Status: implementation SUCCEEDED; exact-head CI VERIFIED; hosted artifact-store qualification NOT VERIFIED; Contour A NOT ACCEPTED.

## Target and resulting revision

- Canonical branch: `Основной`
- Canonical HEAD observed: `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`
- PR #257 branch: `integration/pass316-d1-ledger-current-base-2026-12-12`
- PR #257 final source HEAD: `47eda9f01909f8dbb522b84df4ecc9c6b894c9de`
- PR #257 remains OPEN / DRAFT / UNMERGED.

## Implementation

- `proofs/d1-ledger/src/record-attempt-checkpoint.mjs`: adapter for checkpoint metadata writes. Requires injected trusted artifact verification and trusted time; binds checkpoint to the current running task/attempt, lease generation and input digest; rechecks time immediately before write; resolves ambiguous outcomes only through `first-primary` readback.
- `proofs/d1-ledger/test/checkpoint-adapter.test.ts`: regression tests for record/replay, digest mismatch, expired lease, time advancing before commit, stale generation, input mismatch, sequence gap/conflict, malformed refs, missing authority and append-only guards.
- `proofs/d1-ledger/README.md`: adapter contract and explicit qualification limits.
- Migration 0020 SQL triggers remain the database enforcement boundary for current running lease, D1 wall-clock expiry, attempt/input binding, contiguous sequence and append-only rows.

## Reuse First

Reused existing Cloudflare D1 Sessions API and the pinned Workers Vitest/D1 harness (`@cloudflare/vitest-plugin@1.4.7`, `vitest@4.1.12`). No new packages or frameworks.

Official Cloudflare docs describe `withSession("first-primary")` as starting the session on the primary and maintaining sequential consistency across subsequent session queries. Vitest integration provides `applyD1Migrations` for local D1 migration testing.

## Exact-head evidence

- Isolated D1 Ledger Proof run `49015133306`: SUCCESS.
- Job `150761682683`: SUCCESS. Exact SHA checked out; pinned zizmor 1.33.1; pinned Node 24.9.0; `npm ci --ignore-scripts --no-audit --no-fund`; inert Worker check; D1 migration and authority test suite all SUCCESS.
- Pool Contract Validation run `49015133304`: SUCCESS.
- Read-back confirmed source blob `7c5b5e86cdcd811cbc7244d8cd9ef1e8af0ab9c4`, test blob `a7631f5f4995cf72e9f2fd65139b0a9d96f8ae96`, README commit included in final source HEAD.

## Boundaries and blockers

- The artifact verifier in tests is synthetic. No production R2/object-store verifier, object upload/download, content restoration, retention policy or artifact lifecycle is implemented.
- No hosted D1 migration/write, Worker deployment, real executor, scheduler integration, dispatch, retry authorization, secret access or provider call.
- D1 metadata persistence alone does not prove external artifact bytes exist or can be restored.
- PR #257 and PR #258 have no independent formal reviews observed.
- PR #258 remains at head `20bba612b69892e558d099c88bf5a4452e1e82ed` with base `ac090028793ea2bbf603d6f381ab07894dfc5699`; comparison against PR #257 head `47eda9f01909f8dbb522b84df4ecc9c6b894c9de` is DIVERGED (34 ahead / 7 behind). It must be rebased or reconstructed on the updated base and exact-head CI rerun before integration. PR #258 contains earlier console Passes 321–326; this D1 checkpoint adapter is Pass 327.
- Gemini controller dispatch and Claude runtime remain NOT RUN.

## Next mission

Qualify an approved non-production artifact-store adapter contract and end-to-end checkpoint upload → digest verification → D1 metadata → primary readback → restore/readback path, without enabling execution or retry. Before any hosted resource mutation, require explicit owner approval and free-tier/tenant isolation evidence. Keep PRs Draft until independent review and merge-result gates pass.

Contour A: IN PROGRESS / NOT ACCEPTED. Contour B: BLOCKED.


### Pass 327 — stacked console dependency recheck
- PR #257 final head is `47eda9f01909f8dbb522b84df4ecc9c6b894c9de` on canonical base `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`; exact-head D1 run `49015133306` and Pool Contract run `49015133304` both SUCCESS.
- PR #258 remains OPEN/DRAFT/UNMERGED at `20bba612b69892e558d099c88bf5a4452e1e82ed`, still based on old integration SHA `ac090028793ea2bbf603d6f381ab07894dfc5699`. Compare current PR #257 head to PR #258 head: DIVERGED, 34 commits ahead / 7 behind. Its prior console CI was against the old base and does not qualify the updated integration result. Rebase/reconstruct PR #258 onto the current PR #257 head, then rerun exact-head and merge-result validation. Do not merge out of order.
- PR #258 contains console checkpoint passes 321–326; the D1 checkpoint metadata adapter work in PR #257 is Pass 327. Avoid reusing pass numbers across parallel branches.
