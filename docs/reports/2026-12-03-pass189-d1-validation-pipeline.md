# PASS189 — least-privilege D1 validation pipeline

Date: 2026-12-03

## Target and scope

- Canonical base: `Основной` at `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Source proof: PASS188 clean-base D1 ledger branch, head `d8e56ef202ec37495c47868d9edff548d169b72e`.
- New branch: `integration/pass189-d1-validation-2026-12-03`.
- Workflow commit / current PR head: `f2f5df95333b723878b957733f665e45d148276b`.
- PR #228: https://github.com/VlDMlNSh/developer-cloud-pool/pull/228 (OPEN / DRAFT / UNMERGED).
- Scope limited to adding an isolated validation workflow. No D1 schema/source changes.

## Reuse First

- Reused the repository's existing D1 validation workflow from the earlier PASS155–161 branch as the implementation baseline; retained immutable action pins and the existing Workers Vitest plugin/Miniflare approach.
- Cloudflare's official Workers Vitest integration supports local D1 bindings and migration helpers; Cloudflare documents offline CI operation without credentials or remote resource charges. References: https://developers.cloudflare.com/workers/testing/vitest-integration/ and https://developers.cloudflare.com/workers/testing/vitest-integration/recipes/
- No new package dependencies. Reuse, not a new test framework.

## Workflow contract

- Trigger: push only to this dedicated PASS189 branch. The workflow file is not on the canonical base branch, so a pull_request trigger could not be relied on to execute before the workflow is merged into the base. This avoids falsely treating an absent PR check as validation.
- Runner: ubuntu-24.04; timeout 10 minutes.
- Permissions: contents: read only.
- Checkout: exact `github.sha`, immutable `actions/checkout` commit pin, `persist-credentials: false`.
- Node: exact 24.9.0 via immutable setup-node commit pin; latest lookup and package-manager cache disabled.
- Install: `npm ci --ignore-scripts --no-audit --no-fund`.
- Checks: `npm run check`, then `npm test` for fresh local Workers/D1 migration and authority tests.
- No Cloudflare credentials, hosted D1, provider calls, workflow dispatch, executor launch, deployment, or production writes.

## Evidence and status

- Initial run #47177128723 on `f2f5df95333b723878b957733f665e45d148276b` failed because two test files imported root-level shared attestation modules absent from the clean-base port. This exposed a genuine packaging defect, not a workflow failure.
- Added the two shared modules from the existing PASS124 lineage (source blob SHAs `ffe88af1f6edfc08255c49a641b5811afc66d882` and `6c8d88629dc19ccf15f65f380db79d9dc2a60b4a`) and expanded workflow path filters to include `scripts/**`.
- Corrected exact-head run #47177381079 on `2030e0ce7eccd06312e45232fff9df0b91dc97bb` completed SUCCESS. `npm ci`, `npm run check`, and `npm test` passed; 9 test files / 140 tests passed. Test duration 3.44s. This is local Workers/Miniflare D1 evidence only, not hosted D1.
- PR #228 is Draft and unmerged. No formal review evidence yet.
- PASS188 PR #227 remains separate and Draft. Do not infer PR #227 CI from other SHA runs.
- Final branch compare against canonical base: 47 commits ahead / 0 behind; 44 files changed (41 proof package files, two shared attestation modules and the workflow).

## Final-head governance recheck

- PR #228 current head: `2030e0ce7eccd06312e45232fff9df0b91dc97bb`; OPEN / DRAFT / UNMERGED; mergeable true.
- Exact-head Pool Contract Validation run #47177387689: SUCCESS; exact-head D1 validation run #47177381079: SUCCESS.
- PR reviews: 0; review comments: 0. Independent security review remains NOT RUN.

## Risks / blockers

- Full local D1 test result: SUCCESS (run #47177381079, exact final SHA).
- PR #228 workflow is branch-push validation only. After independent review, integration into the canonical base will be required before it can provide normal PR checks for future changes.
- D1 local runtime tests do not prove hosted D1 behavior, issuer trust, live executor isolation, or production readiness.
- Gemini controller security HIGH remains unresolved; agent dispatch is NOT RUN.
- No independent security review, hosted resource test, or Contour A acceptance.

## Metrics

- New dependencies: 0.
- Workflow permissions: contents: read.
- Secrets read: 0.
- Hosted D1 / external provider / dispatch / deploy / production writes: 0.
- Engineering time and runtime cost: not measured.
- CI status: SUCCESS on exact final head `2030e0ce7eccd06312e45232fff9df0b91dc97bb`; run #47177381079: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47177381079. The earlier failure #47177128723 is retained as defect-discovery evidence.

## Next

Perform independent security review of PR #228 workflow and shared attestation modules; verify current PR head and exact-head checks again. Keep PR #228 Draft until review is complete. Contour A remains BLOCKED / NOT ACCEPTED; Contour B remains BLOCKED.


Governance recheck: active ruleset #26550182 (`Основной — verified`) targets `refs/heads/Основной`, prohibits deletion and non-fast-forward updates, and requires PR-based changes plus review-thread resolution. It currently requires 0 approving reviews and has no required reviewers; default-branch classic protection endpoint reports disabled. Therefore repository rules do not supply independent security approval for this PR. PR #228 has 0 formal reviews and 0 review comments; keep Draft and do not merge until the project's independent security review is completed.
