# Pass 139 — checksum-pinned zizmor pilot and security finding triage

Date: 2026-11-29
Status: VERIFIED (advisory scanner executed; exact-merge-result CI passed); Contour A remains BLOCKED / NOT ACCEPTED.

## Target, scope and constraints
- PR #188 branch: `feat/pass124-readonly-owner-next-controller-2026-11-28`.
- Target PR head before this pass: `12a78080ef7b6eb76c989cf919b429d2c94b9a5b`.
- New PR head after bounded workflow change: `b45f0cfbf9405c51779828de47ec04e4c2202659`.
- Base/default branch `Основной`: `565404f84b6b86afb4dc2d8fa939341f42df6eca`.
- CI merge-result SHA: `4a3f10beb83ce3f40738744850b335bd91b1e651`.
- Scope: add one checksum-pinned, advisory-only zizmor v1.33.1 scan step to Pool Contract Validation; run exact PR merge-result CI; inspect scanner diagnostics; revalidate governance.
- No auto-fix, no write token, no secrets, no provider dispatch, no executor launch, no hosted D1 write, no deployment, no merge, no production mutation.

## Implementation
Modified only `.github/workflows/pool-contract-validation.yml`:
- Download immutable upstream release asset `zizmor-x86_64-unknown-linux-gnu.tar.gz` from the fixed v1.33.1 release URL.
- Verify SHA-256 before extraction:
  `3e6a301c7a820a2501915f5a9de8c0486da82bdec7965f068477538a98743d43`.
- Verify executable version contains `1.33.1`.
- Run `zizmor --no-exit-codes --collect=workflows .`.
- No `--fix`, no GH_TOKEN, no token permissions beyond workflow `contents: read`, no write actions.
- The workflow's existing five-minute job timeout bounds the scan. Findings are advisory/non-blocking; scanner operational errors still fail the step.
- Runtime log proves checksum check OK and reports `zizmor 1.33.1`.

## Scanner findings — material security signal
- zizmor scanned the seven collected workflow files in offline mode. Its log warns that some network-dependent audits and autofixes are unavailable in offline mode; this is not a full remote-action/source audit.
- Summary: 7 findings total, 5 suppressed, 2 unsuppressed: 1 low and 1 high.
- Low: `adhoc-packages` at `.github/workflows/dsh-runtime-evaluation.yml:61` — ad-hoc npm installation of `@deepseek-ai/dsh@0.2.1-rc.5` outside a lockfile. Needs provenance/lockfile review before that evaluation workflow is treated as trusted execution.
- High: `dangerous-triggers` at `.github/workflows/next-event-controller.yml:4` — generic rule flags `issue_comment` as an almost-always-insecure trigger (audit confidence Medium).
- The issue_comment workflow currently has mitigating controls: exact repository and Issue #96; exact comment body `/next`; numeric owner ID and OWNER association checks; read-only `contents/issues/actions` permissions; controller output contract fixes `dispatch=false` and `execution_authorized=false`; controller tests reject dispatch=true and invalid envelopes/digests.
- These controls reduce exposure but do not invalidate the scanner finding by themselves. No suppression was added. Independent security review must explicitly assess the event boundary, fork/PR interaction, actor identity, workflow SHA provenance, and the no-dispatch invariant. Treat the finding as OPEN / NOT QUALIFIED until review.
- Scanner completed successfully because `--no-exit-codes` makes findings advisory; this is not a clean security bill of health.

## Exact-head CI evidence
Both workflows report PR head `b45f0cfbf9405c51779828de47ec04e4c2202659` and explicitly check out the same merge-result `4a3f10beb83ce3f40738744850b335bd91b1e651` (merge of PR head into base `565404f...`).

1. Pool Contract Validation:
   - Run [46293756293](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46293756293)
   - Job `141442970535`: SUCCESS.
   - zizmor checksum/version/audit step SUCCESS.
   - Workflow YAML parse SUCCESS.
   - Pool validator SUCCESS; `WORKER_IMPORT_GRAPH=PASS modules=1 edges=0`.
   - CLI tests 5/5; contract tests 42/42; zero failures.
2. Isolated D1 Ledger Proof:
   - Run [46293756347](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46293756347)
   - Job `141442970619`: SUCCESS.
   - Node 24.9.0; `npm ci --ignore-scripts --no-audit --no-fund`; inert Worker check SUCCESS.
   - 9/9 test files; 140/140 tests passed.
3. Aggregate: 187/187 tests across Pool Contract/CLI and D1 suites on the same merge-result SHA. The scanner findings remain advisory and are reported separately.

## Governance and activation recheck
- PR #188 remains OPEN / DRAFT / UNMERGED; mergeable=true.
- Active ruleset [#26550182](https://github.com/VlDMlNSh/developer-cloud-pool/rules/26550182) still has `required_approving_review_count=0`; formal PR reviews 0. Independent approval is not enforced.
- Default branch `Основной` remains `565404f84b6b86afb4dc2d8fa939341f42df6eca`.
- `.github/workflows/next-event-controller.yml` is present only on the PR branch; default branch Contents API previously returned NOT_FOUND. Live issue_comment activation remains NOT RUN.
- Independent security review: NOT RUN. No dispatch or provider calls.

## Metrics
- Active engineering time: NOT MEASURED.
- Historical cumulative actual time: NOT MEASURED / NOT RECOVERABLE.
- Remaining estimate: 52–95 focused hours, LOW–MEDIUM confidence; unchanged pending independent review and runtime qualification.
- Code/workflow change: one advisory scanner step in one existing workflow. Runtime code changes 0. Dependencies committed/installed in repository 0. CI temporary scanner binary was downloaded to runner temp and removed on job exit.
- CI: 2/2 workflow runs SUCCESS; tests 187/187.
- Scanner: executed; checksum and version VERIFIED; findings 7 total / 5 suppressed / 2 unsuppressed (1 low, 1 high); offline limitations recorded.
- Paid resources 0; secret reads 0; provider calls 0; dispatches 0; executor launches 0; hosted D1 writes 0; deployments 0; merges 0; production mutations 0.
- Maturity remains Stage 2/7 — VERIFIED local integration proof; Stage 3 governance BLOCKED.
- Contour A BLOCKED / NOT ACCEPTED. Contour B DEFERRED.

## Blockers and next bounded step
1. Owner changes ruleset #26550182 to require at least one approving review; re-read effective ruleset after save.
2. Independent reviewer triages high `dangerous-triggers` issue_comment finding and verifies the owner-only read-only control chain; do not suppress before review.
3. Review low `adhoc-packages` finding and decide whether DSH workflow requires lockfile/pinned artifact or should remain isolated/manual.
4. Re-run zizmor after remediation/review, then evaluate whether it can become a required gate.
5. Keep controller inactive until workflow is integrated through approved governance and default-branch presence is independently verified.

## Project links
- PR #188: https://github.com/VlDMlNSh/developer-cloud-pool/pull/188
- Scanner workflow run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46293756293
- D1 workflow run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46293756347
- Context Window: https://github.com/VlDMlNSh/developer-cloud-pool/blob/feat/pass124-readonly-owner-next-controller-2026-11-28/docs/context/GITHUB-CONTEXT-WINDOW.md
- Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
