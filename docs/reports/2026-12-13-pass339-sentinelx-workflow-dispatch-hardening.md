# PASS339 — SentinelX workflow_dispatch trust-boundary hardening

Date: 2026-12-13

## Status

- Implementation: **SUCCEEDED** — the SentinelX enrollment job now runs only when the selected workflow ref is the repository default branch `refs/heads/Основной`.
- Exact-head CI: **VERIFIED** on `bf227e15b5038ff9c7d2f5db959fd09f5039bd60`.
- SentinelX contract tests: **8/8 PASS** in Actions run `49082352342`, job `150979988455`.
- Pool contract/YAML validation: **PASS** in Actions run `49082352308`, job `150979988215`; all workflow YAML parsed and `POOL_CONTRACT_VALIDATION=PASS`.
- Actual enrollment job: **SKIPPED** on PR event by design. No host enrolled and no secret consumed.
- Contour A: **NOT ACCEPTED**. Contour B: **BLOCKED**.

## Target and scope

- Target feature head before change: `5176bb5190c2931c0a1b9eaa466bd14565a80ffe`.
- Base branch: `Основной` @ `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`.
- Working branch: `ops/sentinelx-ephemeral-runner-pass338-2026-12-13`.
- New feature head: `bf227e15b5038ff9c7d2f5db959fd09f5039bd60`.
- PR #266: OPEN, non-draft, unmerged; 13 commits ahead, 0 behind. [PR #266](https://github.com/VlDMlNSh/developer-cloud-pool/pull/266).
- Changed files remain limited to the SentinelX workflow and its static contract test; four files total in PR.

## Security finding and correction

A `workflow_dispatch` event can be selected against a non-default branch. Before this pass, the enrollment job condition checked only the event name. Since the job consumes `SENTINELX_ENROLL_CODE`, executing the workflow from a non-default branch would make the secret-bearing job depend on branch-controlled workflow code.

Correction:
- Enrollment job condition now requires both `github.event_name == 'workflow_dispatch'` and `github.ref == 'refs/heads/Основной'`.
- Added a static contract assertion that pins this exact default-branch condition.
- PR-triggered workflow runs continue to run contract tests only; enrollment remains skipped.

## Verification evidence

- SentinelX workflow run `49082352342`: COMPLETED / SUCCESS on the exact feature head.
  - Job `150979988455`: COMPLETED / SUCCESS.
  - Log: `Ran 8 tests`, `OK`.
  - Enrollment job `150980060254`: SKIPPED, expected for pull_request.
- Pool Contract Validation run `49082352308`: COMPLETED / SUCCESS on the exact feature head.
  - Job `150979988215`: COMPLETED / SUCCESS.
  - All six workflow YAML files parsed successfully.
  - `POOL_CONTRACT_VALIDATION=PASS`.
  - `POOL_DISPATCH_ENABLED=false`.
- Read-back: workflow blob `c9e7d054b4d02246ab601fd8c7e32bb7eae7f708`; test blob `0e76dbc7dace2eee15f78d57a962778d7547c3a0`.
- PR review threads: none. Formal review submissions: none. Per current governance policy, person-based review is not a project gate; automated qualification and runtime evidence remain required.
- Effective repository ruleset details were not available through the connected GitHub read interface: **NOT VERIFIED**. No merge attempted.

## Runtime and host boundary

- SentinelX Free: active 0/1, available 1.
- All three enrolled physical hosts are disabled by the owner; no physical host is active.
- No enrollment code minted; no Actions secret created or read; no host enrolled; no Agent Browser live smoke; no runner dispatch.
- No paid fallback, deployment, merge, or production mutation.

## Reuse and implementation strategy

- REUSE / ADAPT decisions remain those in PASS338: Agent Browser 0.45.0 and the curated default-deny policy; official SentinelX installer/helper/core pinned to immutable upstream revisions.
- BUILD only the GitHub Actions bridge and contract tests. PASS339 is a focused hardening delta, not a new runtime.

## Metrics and risks

- Engineering time: not measured; no factual duration claimed.
- Tests: 8/8 SentinelX contract tests; Pool Contract Validation PASS; YAML syntax PASS.
- Defects: one workflow_dispatch trust-boundary gap found and corrected.
- Remaining risks: effective repository ruleset state NOT VERIFIED; live SentinelX enrollment, capabilities, Agent Browser smoke and cleanup remain NOT RUN; independent automated security role qualification remains NOT RUN.
- Critical path: automated security qualification → verify repository governance and normal integration gates → workflow present on default branch → owner creates one-time code directly in SentinelX and stores it in Actions secret `SENTINELX_ENROLL_CODE` → dispatch → capability/allowlist/browser smoke → cleanup verification.

## Next mission

Run the approved automated qualification roles against immutable head `bf227e15b5038ff9c7d2f5db959fd09f5039bd60` only through the governed controller after its gates are verified. Do not mint or enter an enrollment code until the workflow is on the default branch and ready for the first bounded dispatch. Keep Contour B blocked.


## PASS340 — browser-only SentinelX operation-surface hardening

- Current PR head supersedes PASS339: `d22db8021f6f3e114931da3736dd0b4b334d1b6d`; PR #266 is OPEN, non-draft, mergeable=true, UNMERGED; 16 commits ahead / 0 behind.
- Pinned SentinelX Core policy inspection found `allowed_commands` restricts only `exec`, not other operation families. Workflow now disables all registered non-browser operations except required introspection and constrained exec; `file_ops.paths: []`; no service-control grants.
- Installer output is created with `umask 077`, removed after success/failure and again during unconditional teardown.
- Two contract tests added. Exact-head SentinelX run `49082970088`, job `150981935688`: SUCCESS; 10/10 tests. Enrollment job `150981987047`: SKIPPED on PR event by design.
- Exact-head Pool Contract run `49082970093`, job `150981935832`: SUCCESS; YAML and security invariants PASS.
- SentinelX live enrollment/capability/browser smoke/cleanup NOT RUN. All physical hosts disabled; Free plan 0 active / 1 available. No enrollment code or Actions secret touched.
- Governance: Cloud Pool ruleset `26550182` is active; PR required; 0 approving reviews required; review-thread resolution applies. PR #266 is already non-draft and is the owner-facing merge request. User explicitly requested PR links as the review/approval surface and does not want a separate independent-review loop. Accordingly, do not dispatch a separate Gemini reviewer for this PR; present the PR link and evidence. Keep CI, security contract tests, ruleset and provenance checks mandatory.
- Next: owner may review/merge PR #266 through GitHub when ready. Do not merge on the owner's behalf. After merge, verify default-branch workflow and then prepare the first bounded ephemeral-runner dispatch.
