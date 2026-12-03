# PASS190 — workflow security scan and exact-head D1 revalidation

Date: 2026-12-03

## Target and scope

- Canonical PR base: `Основной` at `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- PR #228 branch: `integration/pass189-d1-validation-2026-12-03`.
- Previous head: `de57027a07c9cab39b4c04dea33ec1cc26feb301`.
- Final PASS190 head: `b93de66ce90b25248eb2f34bfb0a027a35450189`.
- PR #228: https://github.com/VlDMlNSh/developer-cloud-pool/pull/228 — OPEN / DRAFT / UNMERGED.
- Changed-file count remains 44; compare: 49 commits ahead / 0 behind canonical base.
- Scope: add an offline, least-privilege zizmor workflow audit to the existing D1 proof validation job; correct its token configuration; re-run exact-head CI. No D1 source or migration changes.

## Reuse First

- Reused `zizmor`, mature MIT-licensed GitHub Actions static analysis, rather than creating a bespoke workflow linter. Official repository: https://github.com/zizmorcore/zizmor.
- Reused official `zizmorcore/zizmor-action` at immutable commit `3fad594c7b9a736b2a222eb753c7167a64c6b04b`; GitHub commit verification returned valid. Action pins zizmor 1.33.1 and its Python wheel dependencies with hashes in its lockfile.
- Existing `actions/checkout` and `actions/setup-node` commits are pinned and their GitHub commit signatures verify valid.
- Zizmor documentation states it audits workflow/action definitions, not imported script source. Therefore the clean scan is workflow-specific, not a full source-code security certification.
- No npm or runtime dependency added.

## Change

Added a workflow step:
- `zizmorcore/zizmor-action@3fad594c7b9a736b2a222eb753c7167a64c6b04b`
- Tool version `1.33.1`, persona `auditor`, minimum severity `informational`.
- Input restricted to `.github/workflows/d1-ledger-proof-validation.yml`.
- `online-audits: false`, `advanced-security: false`, no SARIF upload.
- Uses a non-secret placeholder token because the action/CLI requires a non-empty GH_TOKEN environment variable even in offline-audit mode; no real GitHub API token is passed to zizmor.
- Workflow permissions remain `contents: read`; checkout credentials remain non-persistent.

The first scanner attempt failed because an empty token is rejected by zizmor's CLI. The workflow was corrected to use a non-secret placeholder while explicitly disabling online audits. The corrected run passed.

## Exact-head evidence

Final head: `b93de66ce90b25248eb2f34bfb0a027a35450189`.

- D1 Validation run #47179247624: SUCCESS. Checkout, zizmor, Node setup, npm ci, Worker syntax check, and D1 tests all passed.
- Zizmor 1.33.1 output: `No findings to report` for the single workflow file.
- D1 suite: 9/9 test files, 140/140 tests passed; test duration 5.68s.
- Pool Contract Validation run #47179263852: SUCCESS on the same head.
- `package-lock.json`: lockfile v3; 159 packages; all resolved URLs are under `registry.npmjs.org`; every resolved package has an integrity hash. Three packages declare install scripts (`esbuild`, `fsevents`, `workerd`), and npm lifecycle scripts are disabled with `--ignore-scripts`.
- Workflow job token permissions reported by GitHub: contents read only. No Cloudflare secrets, hosted D1, provider calls, dispatch, deployment, or production writes.

Run links:
- https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47179247624
- https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47179263852

## Manual review boundary and findings

Inspected the new workflow, package manifest/lockfile, Vitest migration manifest, Wrangler local D1 bindings, and the two imported owner-next API attestation modules.

- Workflow-level checks: no zizmor findings; immutable action refs; least-privilege permissions; no PR/fork trigger; exact SHA checkout; no persistent checkout credentials; no cache; npm scripts disabled; no deploy or remote D1 action.
- Imported API collector: fixed `api.github.com` origin; GET-only; redirect mode error; bounded 256 KiB response; 3-second timeout; repository path allowlist; no write method. It is only exercised with test doubles in this local proof; no live API token or network request was used by this workflow.
- Envelope verifier enforces exact object keys, strict duplicate-key rejection, SHA/digest shape, owner/repository/issue identity and `dispatch:false` / `executionAuthorized:false`.
- This was a bounded internal source inspection, not an independent security review of all 44 files. Zizmor does not inspect the imported JavaScript modules or SQL migrations. Independent security review: NOT RUN.

## Governance and blockers

- PR #228 remains OPEN / DRAFT / UNMERGED; formal reviews 0; inline review threads 0.
- Active ruleset #26550182 targets canonical `Основной`, requires PR flow and review-thread resolution, but sets required approving reviews to 0 and has no required reviewers. Ruleset therefore does not create an independent review gate.
- Issue #140 remains OPEN. Its existing text lists independent/external review requests as out of scope, while the project-level operating instructions require independent qualification/acceptance. This governance mismatch is unresolved; do not silently waive the project-level acceptance requirement.
- Canonical default currently has no `.github/workflows/gemini-batch-dispatch-controller.yml` and no `.github/workflows/next-event-controller.yml` (both contents lookups returned 404). Gemini dispatch and live owner /next ingress remain NOT RUN / BLOCKED.
- Hosted D1 semantics, live webhook authenticity, executor sandbox, provider routing/quotas, durable remote UI/state, independent qualification and Contour A acceptance remain NOT VERIFIED.
- Contour B remains BLOCKED.

## Metrics

- New dependencies: 0.
- Workflow static scan: SUCCESS, no findings in the scoped workflow.
- D1: 140/140; 9/9 files.
- Pool Contract: SUCCESS.
- Real secrets read: 0; real GitHub API token supplied to zizmor: 0.
- Hosted D1 / provider calls / dispatch / executor launch / deployment / production writes: 0.
- Engineering time and monetary cost: NOT MEASURED.

## Next

1. Obtain an independent security review of PR #228, including SQL migrations and both imported attestation modules; this cannot be replaced by the scoped zizmor scan.
2. Resolve the Issue #140 versus project-level independent-review governance mismatch without weakening the project-level acceptance requirement.
3. Keep PR #228 Draft and unmerged until independent review and governance gates are evidenced.
4. Continue Contour A only. Do not start Contour B.

Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
