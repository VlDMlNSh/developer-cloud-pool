# Pass 194 — D1 source-receipt API-attestation hardening

Date: 2026-12-03
Status: source change VERIFIED by exact-head D1 CI; independent review NOT RUN; Contour A BLOCKED / NOT ACCEPTED.

## Target and scope
- Parent proof PR #228: `b93de66ce90b25248eb2f34bfb0a027a35450189`.
- Previous parser PR #229: `eeff6dea8691bc0ec7630b66ac0f6f8600c8c9d3`.
- PASS 194 branch: `fix/pass194-require-api-attestation-inserts-2026-12-03`.
- Final code HEAD: `2d7c5394422f7512b81f9350c56fa945bf040bb2`.
- PR #230: https://github.com/VlDMlNSh/developer-cloud-pool/pull/230 — OPEN / DRAFT / UNMERGED, stacked on PR #229.

## Implemented
1. Migration `0018_api_attested_source_comment_receipts.sql` now requires the complete API-attestation tuple for every new INSERT. The all-empty legacy sentinel is no longer an accepted new-write branch. Existing rows are not rewritten; the guard is BEFORE INSERT only and added columns retain empty defaults.
2. Legacy non-attested `admitGitHubNextEvent` now returns `DENY / API_ATTESTATION_REQUIRED` before storage access. The API-attested entry point remains `admitGitHubNextAttestedEvent`.
3. Integration tests now exercise API-attested admission for receipt persistence, retries, fault recovery, and SQL guard probes.
4. Migration-upgrade test proves a new all-empty sentinel INSERT is rejected and a fully attested INSERT is accepted and read back.
5. Direct adapter test proves the legacy entry point denies without touching storage.
6. The isolated D1 workflow allows the stacked PR base and PASS 194 push branch so exact-head checks execute.

## Exact-head evidence
Final head: `2d7c5394422f7512b81f9350c56fa945bf040bb2`.
- Isolated D1 Ledger Proof push run #47195030270: SUCCESS; 9/9 test files, 145/145 tests; job #144570629109.
- Isolated D1 Ledger Proof pull_request run #47195042437: SUCCESS; exact same head; job #144570809737.
- Zizmor v1.33.1 on scoped workflow: no findings.
- `npm ci --ignore-scripts --no-audit --no-fund`: SUCCESS.
- `npm run check`: SUCCESS.
- Vitest: 145/145 PASS, 9/9 files.
- Earlier iterations: run #47194410568 failed 13/145 while legacy tests still exercised the old adapter; run #47194851089 failed 2/145 due expected cross-check error ordering and a direct SQL probe missing attestation fields. Both causes were corrected; final exact-head runs above are green.

## Limitations and open gates
- A dedicated pre-0018 historical source-receipt fixture is still NOT RUN. Existing-row preservation is structurally supported by additive columns with empty defaults and an INSERT-only trigger, but it is not yet independently demonstrated by a pre-migration receipt readback test.
- Pool Contract Validation for PR #230 exact head: NOT VERIFIED.
- PR #230 formal reviews: 0; review threads: 0; independent security review NOT RUN.
- Issue #140 remains OPEN. Ruleset #26550182 remains active but requires 0 approving reviews and no named required checks.
- Parent PRs #228/#229 remain OPEN/DRAFT/UNMERGED; do not merge this stacked child independently.
- Gemini controller availability/dispatch and executor qualification remain NOT VERIFIED / NOT RUN.

## Safety
No secrets read; no hosted D1, provider calls, dispatch, executor launch, deployment, merge, production mutation or paid resources. `dispatch=false` and `executionAuthorized=false` remain enforced.

## Reuse First
Reused existing SQLite/D1 trigger semantics, Cloudflare Workers Vitest upgrade harness, API envelope verifier and pinned zizmor workflow. Dependencies added: 0.

## Metrics
- Files changed in PR #230: 6.
- Tests: 145/145 PASS on final exact head.
- CI runs: 2 exact-head D1 SUCCESS; Pool Contract NOT VERIFIED.
- Defect fixed in code: 1 HIGH sentinel INSERT bypass.
- Remaining verification gap: 1 historical-row upgrade fixture.
- Actual engineering time: NOT MEASURED.
- Independent executor qualifications added: 0.

## Next
Add a dedicated pre-0018 historical receipt fixture proving the row remains readable with empty attestation defaults after applying migration 0018; then run exact-head D1 and Pool Contract CI and request independent security review. Keep PR #230 Draft and the stack unmerged.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
