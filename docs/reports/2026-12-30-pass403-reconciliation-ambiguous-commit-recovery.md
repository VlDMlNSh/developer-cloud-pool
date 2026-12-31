# PASS403 — reconciliation ambiguous-commit recovery coverage

Date: 2026-12-30
Status: SUCCEEDED (test-only source change) / NOT VERIFIED (CI) / NOT ACCEPTED (Contour A)

## Frozen target and scope
- Canonical Cloud Pool ref revalidated: `Основной` @ `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Parent source PR #288: `integration/pass386-d1-proof-rebase-canonical-2026-12-27` @ `bf966bfeb4598bc0f8d23e38560489e0f3c110f4`, OPEN/DRAFT/UNMERGED.
- Stack parent PR #289: `security/pass402-reject-backslash-api-paths-2026-12-30` @ `12e2cbee5326ad910d468e96c214193f520184e1`, OPEN/DRAFT/UNMERGED.
- PASS403 branch: `security/pass403-reconciliation-ambiguous-commit-recovery-2026-12-30` @ `ebe360b37f77943944e0cfaad670719d38c0d82f`.
- PR #290: https://github.com/VlDMlNSh/developer-cloud-pool/pull/290; base PR #289 branch; OPEN/DRAFT/UNMERGED; 1 commit, 1 file, 57 additions, 0 deletions; formal reviews 0.
- Scope: add one synthetic fault-injection test to `proofs/d1-ledger/test/reconciliation.test.ts`; no runtime code, migrations or dependency changes.

## Reuse First
Reused the existing reconciliation adapter and pinned Cloudflare Workers Vitest/D1 harness (`@cloudflare/vitest-plugin@1.4.7`, `vitest@4.1.12`). No new dependencies, frameworks, services or compute providers.

## Finding and change
The reconciliation adapter already catches a write exception and performs a primary readback. If the exact immutable decision exists, it returns `RECONCILIATION_ALREADY_RECORDED`; otherwise it fails closed. Existing coverage tested exact replay and lease lost-ack recovery, but did not simulate the reconciliation insert committing before its acknowledgement is lost.

Added a synthetic D1 wrapper that executes the real local insert and then throws once. The test asserts:
- primary readback recognizes the exact committed decision;
- dispatch, execution, state transition and retry authorization remain false;
- exactly one immutable reconciliation decision exists.

The test does not authorize or execute retry/dispatch.

## Verification
- GitHub readback of edited test file succeeded; blob SHA `f39de133133f69b987c2a5e9ea8908b080ae4e0b`.
- Compare from PR #289 base: exactly 1 commit ahead, 0 behind; exactly 1 changed path; 57 additions / 0 deletions.
- PR #290 created and read back as OPEN/DRAFT/UNMERGED.
- Exact-head Actions lookup for `ebe360b37f77943944e0cfaad670719d38c0d82f`: no runs returned. This is expected from current workflow filters: D1 proof PR trigger targets only `Основной`; its push trigger targets only `integration/pass189-d1-validation-2026-12-03`. PR #290 targets the PASS402 branch, so neither workflow is eligible. Pool Contract Validation likewise targets PRs into `Основной` or pushes to `Основной`. No workflow dispatch route is declared in these workflow files. CI status: NOT RUN, not a pass.
- Local test execution: NOT RUN in this environment. No numeric test count claimed.
- PR #288 exact-head prior runs 52699440211 and 52699440310 remain SUCCESS for its older SHA only; they do not validate PASS403.
- PR #289 exact-head prior runs 52708276369 and 52708276443 remain SUCCESS for its older SHA only; they do not validate PASS403.

## Governance and safety
- Ruleset #26550182 remains ACTIVE on `refs/heads/Основной`; PR required, deletion/non-fast-forward prohibited, review-thread resolution required, no bypass actor, current user bypass = never. Required approvals are configured as 0, but formal review evidence is still 0 on PR #288/#289/#290.
- Issue #96 remains OPEN; all admission/dispatch paths remain fail-closed.
- Cloudflare identity remains mismatched: current connector account list exposes `c3bdc38d5b8dd4a3525add3674f4536a`; intended existing Pages owner account `236595d3-f486-4aff-b485-f1c06dad2ea2` is absent. No redundant Pages request, token/secret read, Cloudflare write, hosted D1 operation or deployment.
- Gemini/Claude dispatch: NOT RUN. Provider calls: 0. Merge: 0. Production mutations: 0.

## Metrics
- Actual elapsed engineering time: not instrumented; no duration claim.
- Estimated scope: one test file, one regression scenario, one commit; estimate is scope-based, not elapsed time.
- Progress: test coverage change committed; CI/review/merge NOT VERIFIED.
- Defects: no runtime defect demonstrated; coverage gap closed in source, pending execution.
- Critical path: workflow eligibility for stacked PRs, independent review, Cloudflare owner-account access, live UI/routing/state/quota/security/audit qualification.

## Next
1. Establish an approved exact-head CI path for stacked PRs without broadening permissions or bypassing governance; alternatively wait for parent stack to land through normal review and re-run against eligible base.
2. Keep PR #290 DRAFT / UNMERGED until exact-head test evidence and independent review exist.
3. Continue Contour A only. Contour B remains BLOCKED until Contour A is ACCEPTED.

Related:
- PR #288: https://github.com/VlDMlNSh/developer-cloud-pool/pull/288
- PR #289: https://github.com/VlDMlNSh/developer-cloud-pool/pull/289
- Issue #96: https://github.com/VlDMlNSh/developer-cloud-pool/issues/96
- MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
