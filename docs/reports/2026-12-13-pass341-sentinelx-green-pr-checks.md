# PASS341 — Fully green PR checks: split SentinelX dispatch workflow

Date: 2026-12-13

## Result

- PR #266: **MERGED** into `Основной`; merge commit `bbf5e57cd70d8c00ca4499211202184cc75ff0de`.
- Root cause of merge UI not fully green: the PR-triggered workflow declared the enrollment job and marked it `SKIPPED` by design.
- Correction is in PR #267: separate PR-only contract workflow from manual-only enrollment workflow.
- PR #267: OPEN, non-draft, mergeable=true; 3 commits ahead, 0 behind; exact head `8df8218a4527971cdd4b66d10b26985d5491d484`.
- Exact-head CI: **2/2 checks SUCCESS, zero skipped checks**.
  - SentinelX contract run `49083622335`, job `150983967100`: SUCCESS.
  - Pool Contract Validation run `49083622328`, job `150983967080`: SUCCESS; workflow YAML parsing and security contract validation passed.
- Static contract tests in the PR workflow passed; runner-dispatch workflow is manual-only and requires `workflow_dispatch` plus exact default ref `refs/heads/Основной`.
- SentinelX inventory: Free plan, 0 active / 1 available; all three physical hosts disabled.
- No enrollment code minted, no Actions secret accessed, no runner dispatched, no host enrolled, no paid fallback or production mutation.

## Scope of PR #267

- `.github/workflows/sentinelx-ephemeral-runner.yml`: PR-only contract workflow; no enrollment job and therefore no intentionally skipped check.
- `.github/workflows/sentinelx-ephemeral-runner-dispatch.yml`: manual-only workflow with contract tests then protected runner enrollment.
- `tests/test_sentinelx_ephemeral_runner.py`: checks disjoint triggers and preserves secret, least-privilege, browser-only, pinning and cleanup assertions.

## Evidence

- PR #266 merged: https://github.com/VlDMlNSh/developer-cloud-pool/pull/266
- PR #267 owner-facing merge request: https://github.com/VlDMlNSh/developer-cloud-pool/pull/267
- SentinelX CI run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49083622335
- Pool Contract CI run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49083622328
- Exact feature head: `8df8218a4527971cdd4b66d10b26985d5491d484`.
- Base: `Основной` @ `bbf5e57cd70d8c00ca4499211202184cc75ff0de`.
- PR check-runs API readback: total_count=2; both completed/success; no skipped check.

## Governance and next

- Active ruleset `26550182`: PR required, zero approving reviews required, review-thread resolution required.
- User preference: present PR links for review/merge; no repetitive independent-review cycles. PR #267 is the owner-facing merge request.
- Next: owner merges PR #267. Then verify manual dispatch workflow exists on default branch, confirm Actions secret presence without reading value, prepare one-time enrollment code and run the first bounded ephemeral runner.
- Live enrollment/capability/browser smoke/cleanup remain NOT RUN.
- Contour A NOT ACCEPTED; Contour B BLOCKED.
