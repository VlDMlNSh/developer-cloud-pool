# Pass 193 — migration 0018 legacy-sentinel INSERT policy audit

Date: 2026-12-03
Status: VERIFIED finding / remediation PLANNED; Contour A BLOCKED / NOT ACCEPTED.

## Scope and target
Audited the current D1 proof lineage represented by PR #228 head `b93de66ce90b25248eb2f34bfb0a027a35450189`, and dependent PR #229 head `eeff6dea8691bc0ec7630b66ac0f6f8600c8c9d3`. No source changes were made in this pass.

## Finding — HIGH: migration 0018 accepts unattested new receipt rows
File: `proofs/d1-ledger/migrations/0018_api_attested_source_comment_receipts.sql`, blob `a7cbb7527d3dbe0882b68a88d13e15a3b3bbb1c6`.

The BEFORE INSERT guard explicitly accepts either:
1. all attestation columns at their legacy empty sentinel values; or
2. a fully populated API attestation tuple.

Because this is a BEFORE INSERT trigger, the first branch applies equally to newly inserted rows. It does not merely preserve historical rows. Consequently a caller can create a new source-comment receipt without API attestation by supplying/defaulting the all-empty sentinel tuple. This contradicts the migration comment's stated intent that legacy rows remain readable while new attested writes are checked, and weakens the trust boundary for new receipt creation.

The application composition in `proofs/d1-ledger/src/github-next-event.mjs` also defaults absent attestation fields to empty strings/version 0 in receipt comparison and INSERT binding, so the legacy composition path can still reach this SQL branch. This confirms the issue is reachable at the adapter boundary, not only a theoretical raw-SQL concern.

## Safe remediation design
- Preserve existing rows and their legacy sentinel values; do not rewrite historical records.
- Change the INSERT guard so every newly inserted row must satisfy the complete attestation tuple.
- Keep historical rows readable through SELECT; do not add a read filter that hides legacy evidence.
- Remove or explicitly quarantine the legacy non-attested write composition so callers cannot silently default to sentinel values.
- Add migration-upgrade coverage proving: a pre-0018 legacy receipt remains readable after migration; a new all-empty sentinel INSERT is rejected; a fully attested INSERT succeeds; the legacy adapter path fails closed.
- Re-run exact-head D1 and Pool Contract CI; retain dispatch=false and executionAuthorized=false.

No implementation was attempted because the full receipt table schema/fixture and legacy composition compatibility need to be tested together; changing only the trigger without a migration-upgrade regression could silently break the historical-read guarantee.

## Revalidation
- PR #228: OPEN / DRAFT / UNMERGED; head `b93de66ce90b25248eb2f34bfb0a027a35450189`; base default `34e8c055d20874966382a9de1b0c4ed341a667d2`; 44 changed files.
- PR #229: OPEN / DRAFT / UNMERGED; head `eeff6dea8691bc0ec7630b66ac0f6f8600c8c9d3`; stacked on PR #228; 3 changed files.
- PR #229 exact-head D1 run #47190774358: SUCCESS, 9/9 files, 144/144 tests. Pool Contract run #47190774327: SUCCESS. These tests do not cover the migration 0018 bypass.
- PR #229 formal reviews: 0; review threads: 0. Independent security review NOT RUN.
- Issue #140 remains OPEN. Active ruleset #26550182 requires PR and review-thread resolution but 0 approvals and no required status contexts.
- Canonical branch is still recorded as `34e8c055d20874966382a9de1b0c4ed341a667d2`; the attempted direct branch-ref endpoint did not resolve, so a fresh direct HEAD read is NOT VERIFIED in this pass.
- Gemini dispatch controller and independent executor qualification remain NOT VERIFIED / NOT RUN. No secret values read, hosted D1 writes, provider calls, dispatch, executor launch, deployment, merge, production mutation or paid resources.

## Reuse First
Reused the existing SQLite/D1 trigger model, migration-upgrade harness, Workers Vitest suite and existing receipt adapter. No new dependencies or external OSS components required.

## Metrics
- Source files changed: 0.
- New tests run in this pass: 0; existing exact-head CI evidence rechecked.
- Defects: 1 HIGH confirmed (new legacy-sentinel receipt insertion).
- Actual engineering time: NOT MEASURED.
- CI status: existing PR #229 exact-head runs SUCCESS; no new CI triggered.
- Executor qualification gained: 0.

## Next
Implement the narrowly scoped migration 0018 INSERT policy correction and negative-first migration/adapter tests on a branch stacked on the current proof lineage; then obtain independent security review before any merge/activation.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
