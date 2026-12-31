# PASS404 — exact-head CI for stacked security branches

Date: 2026-12-30
Status: VERIFIED — exact-head CI succeeded on PASS403 head; PR review/merge NOT VERIFIED; Contour A NOT ACCEPTED.

## Target and baseline
- Canonical Cloud Pool default branch: `Основной` @ `a831f4a76c66ef12474f8ab4a7ea899d751de4fd` (confirmed by repository branch listing).
- PASS403 PR #290 base: `security/pass402-reject-backslash-api-paths-2026-12-30` @ `12e2cbee5326ad910d468e96c214193f520184e1`.
- PASS403 PR #290 head after PASS404: `security/pass403-reconciliation-ambiguous-commit-recovery-2026-12-30` @ `6efcc3b45a74d8afeb7720f3526b246e26f10999`.
- PR #290: OPEN/DRAFT/UNMERGED; 4 commits relative to PR #289 base; 3 files changed; 60 additions / 0 deletions; formal reviews 0.

## Finding
PASS403 had no Actions runs because both workflows' pull_request filters only accepted PRs targeting canonical `Основной`; the D1 workflow's push filter accepted only one historical integration branch. PR #290 is deliberately stacked on PR #289, so PR event filters did not match. Branch push is the supported event for exact-head testing of this stack without retargeting the PR to canonical (which would inflate the PR diff).

## Reuse First
No new CI framework or third-party action. Reused the existing GitHub-hosted workflows, pinned zizmor audit, existing YAML/security validator and pinned Workers Vitest/D1 test harness. No new dependencies.

## Changes
- `.github/workflows/d1-ledger-proof-validation.yml`: add `security/pass*` to push branch filters; keep pull_request base filter unchanged. Added a concise comment explaining the read-only stacked-PR purpose.
- `.github/workflows/pool-contract-validation.yml`: add `security/pass*` to push branch filters; keep pull_request base filter unchanged. The optional Chrome lifecycle remains PR-only.
- Both workflows retain `permissions: contents: read`; no secrets are introduced or exposed.
- A single Git tree/commit update placed both workflow edits in one final commit, so both workflows ran against the same final HEAD.

## Exact-head verification
Head SHA: `6efcc3b45a74d8afeb7720f3526b246e26f10999`.

1. [Pool Contract Validation — run 52714797886](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52714797886): completed SUCCESS. YAML parsing, dispatch-disabled guard and pool security contract validation passed. Optional browser smoke SKIPPED (push event).
2. [Isolated D1 Ledger Proof — run 52714797858](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52714797858): completed SUCCESS. Pinned zizmor, pinned Node setup, npm ci, inert Worker check, fresh local D1 migration/authority tests, deterministic Pages staging-package validation all passed. Preview artifact build/upload steps SKIPPED on push. No deployment.
3. Both runs' head SHA is exactly `6efcc3b45a74d8afeb7720f3526b246e26f10999`; both are push events associated with PR #290.
4. D1 job steps independently re-read: every executed step completed SUCCESS; optional push-inapplicable artifact/deployment staging steps SKIPPED. No hosted D1.
5. The PASS403 regression test was included in the exact-head D1 test suite; test count was not separately extracted, so no count is claimed.
6. Local test execution: NOT RUN separately. GitHub-hosted exact-head suite: VERIFIED.

## PR and governance
- PR #290 remains OPEN/DRAFT/UNMERGED, base PR #289 branch, head `6efcc3b...`; formal reviews 0. PR body updated with exact-head evidence.
- PR #288 and #289 remain OPEN/DRAFT/UNMERGED; formal reviews 0.
- Docs PR #283 remains OPEN/DRAFT/UNMERGED; formal reviews 0.
- Ruleset #26550182 remains ACTIVE on canonical `refs/heads/Основной`: PR required, no bypass actor, review-thread resolution required, approvals configured 0.
- Issue #96 remains OPEN and admission/dispatch fail-closed.
- No workflow_dispatch, bypass, PR retarget, merge, hosted D1 write, secret read, provider call, Gemini/Claude dispatch, Cloudflare mutation, preview deployment or production mutation.

## External identity blocker
Cloudflare connector account inventory still exposes only `c3bdc38d5b8dd4a3525add3674f4536a`; intended existing Pages owner account `236595d3-f486-4aff-b485-f1c06dad2ea2` remains unavailable. No Pages/D1 project calls or writes were attempted.

## Metrics
- Actual elapsed time: not instrumented.
- Scope estimate: two workflow trigger edits, one atomic Git commit, one PR metadata update, two exact-head workflows.
- Exact-head CI: 2/2 SUCCESS.
- Defects: stacked-branch CI gap closed; no runtime defect demonstrated by this pass.
- Critical path: independent review and normal merge integration for PR #288/#289/#290; restore Cloudflare owner-account access; complete UI, executor routing, state, quotas, isolation, audit and independent Contour A acceptance.

## Next
1. Keep PR #290 DRAFT/UNMERGED until independent review and parent stack integration are handled under normal governance.
2. Continue Contour A by checking remaining admission/recovery/lease invariants and runtime acceptance evidence.
3. Contour B remains BLOCKED until Contour A is ACCEPTED.

Related:
- PR #290: https://github.com/VlDMlNSh/developer-cloud-pool/pull/290
- PR #289: https://github.com/VlDMlNSh/developer-cloud-pool/pull/289
- PR #288: https://github.com/VlDMlNSh/developer-cloud-pool/pull/288
- Issue #96: https://github.com/VlDMlNSh/developer-cloud-pool/issues/96
- MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
