# Pass 214 — Cloud Pool runtime and API credential utilization audit

Date: 2026-12-07
Status: **VERIFIED — runtime posture and workflow contracts inspected; full pool remains NOT RUN / NOT ACCEPTED.**

## Direct answer

Cloud Pool is partially hosted, not fully running as an AI execution pool.

- A Cloudflare Pages observer preview is reachable at https://preview-pass209.developer-cloud-pool.pages.dev/ (previously qualified as an observer preview, not as a control plane).
- Cloudflare D1 has a preview-only binding/state record; it is not evidence of production durable task admission.
- GitHub-hosted Actions runners are actually executing CI and scheduled supervisor checks. These are ephemeral jobs, not persistent workers.
- No qualified AI task execution, model routing, Gemini dispatch, or four-agent campaign is evidenced on canonical default branch.
- API secrets may exist in repository settings, but their existence, values, provider validity, identity ownership and quotas cannot be read or inferred through this audit. No secret values were accessed.

## Source state

- Repository: `VlDMlNSh/developer-cloud-pool`.
- Default branch: `Основной`.
- Current default HEAD at audit: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Repo metadata reports latest push on 2026-12-06.
- Context Window on default branch was stale (header last refreshed 2026-11-08; observed HEAD still `197ba98...`). This addendum supersedes its older runtime and SHA claims.
- PR #235: OPEN / DRAFT; head `c6aa5e84df57c9f6b790db896198a60ec422124f`, base `Основной`; observer preview bootstrap only. Its latest exact-head CI runs 47704750554, 47704750565, 47704750583 succeeded, but PR is not merged and does not qualify execution.
- PR #224 runner resource probe: OPEN / DRAFT; head `6d905df79408f65df0e9bcaf28da8ac20a37c99f`; five commits, two files, no reviews. The corresponding canonical workflow is a manual read-only probe; PR code is not merged.
- PR #218 four-agent wave/admission integration: OPEN / DRAFT; head `cebf5091e377fddf5243e300c892f4dcafe85810`; stacked on another feature branch, 20 commits / 32 files, no reviews. Its inspected `next-event-controller.yml` is read-only owner event collection with contents/issues/actions read permissions; it is not the Gemini batch dispatch controller and does not dispatch model calls.
- Other Telegram and D1 PRs remain draft/stacked; they are not evidence of a live worker pool.

## Canonical workflow audit

The default branch workflow directory contains five workflows:

1. `.github/workflows/pool-supervisor.yml` — scheduled `Pool Supervisor (retired heartbeat)`. The job runs only the retirement invariant, not task scheduling or dispatch. The workflow binds `vars.POOL_DISPATCH_ENABLED`.
2. `.github/workflows/pool-worker.yml` — manual legacy worker entrypoint that deliberately exits non-zero with a message that no task was accepted or executed.
3. `.github/workflows/runner-resource-probe.yml` — manual, read-only host inventory. Its summary explicitly says no agents are installed, no secrets accessed, and no profile qualified.
4. `.github/workflows/dsh-runtime-evaluation.yml` — manual DSH package/profile smoke. It explicitly supplies no model/API credentials, performs no model task and does not qualify provider connectivity or untrusted workload execution.
5. `.github/workflows/pool-contract-validation.yml` — CI contract/security validation; reads `vars.POOL_DISPATCH_ENABLED` and fails if it is true.

### Live evidence

- Scheduled supervisor run `47674105107` on 2026-12-06, run SHA `34e8c055d20874966382a9de1b0c4ed341a667d2`: SUCCESS.
- Job `146159763159`: SUCCESS.
- Log explicitly reports `POOL_DISPATCH_ENABLED: false`.
- Supervisor output: `Pool Supervisor heartbeat only: legacy label-driven DSH dispatch is retired; D1-backed admission and the qualified CODE executor are not yet deployed.`
- This is proof the retirement heartbeat ran on a hosted runner, not proof a pool worker ran.
- Runner resource probe and DSH runtime evaluation are workflow_dispatch-only; this audit session has no available GitHub workflow-dispatch action, so both remain NOT RUN.
- Recent successful CI runs on PR #235 are PR validation only, not production/default deployment or agent execution.

## API secrets and model capacity

- GitHub's available read connector explicitly does not support sensitive secrets endpoints. Secret names/presence and secret values are NOT VERIFIED.
- No secrets were read, printed, copied, tested or passed into a workflow.
- Canonical workflows inspected do not pass Gemini API credentials to any model execution job. DSH evaluation says no model/API credentials are supplied.
- No Gemini batch dispatch controller exists among the five workflows on canonical default branch.
- Therefore additional Gemini API keys are **not currently evidenced as being consumed by the canonical Cloud Pool runtime**. Their provider validity, separate account identities and quotas remain NOT VERIFIED.
- `POOL_DISPATCH_ENABLED=false` was observed in the latest scheduled supervisor job log. Do not enable it as a shortcut: the worker, admission, provider router, quotas, sandbox and provenance are not qualified.
- GitHub Actions runners provide real ephemeral compute for CI/heartbeat jobs. They are not dedicated, continuously running workers; parallel CI jobs do not imply an operational agent pool.

## Reuse First and capacity decision

- REUSE: GitHub Actions hosted runners for bounded CI and safe resource probes.
- REUSE: Cloudflare Pages/D1 preview for observer UI and non-production state experiments, subject to free-tier verification.
- ADAPT: existing read-only owner /next event collector; it is not execution authorization.
- BUILD only where missing: authenticated durable task admission, qualified worker runtime, provider adapter/router, per-account quota ledger and audit binding.
- Do not install an additional orchestration framework before the durable admission/worker trust boundary is qualified.
- No paid fallback, no production deployment, no D1 writes, no secrets access, no provider calls, no Gemini dispatch, no Claude/server-3 access, no merge.

## Acceptance posture

- Web observer preview: AVAILABLE (preview only).
- GitHub-hosted CI compute: VERIFIED.
- Scheduled retirement heartbeat: VERIFIED.
- Persistent worker pool: NOT RUN.
- Task scheduler / durable claims / leases: NOT QUALIFIED for end-to-end execution.
- Model router / provider connectivity: NOT RUN.
- Gemini independent agents: NOT RUN.
- API secret presence and provider validity: NOT VERIFIED.
- Quota separation: NOT VERIFIED.
- Mobile/desktop authenticated console: NOT QUALIFIED.
- Contour A: NOT ACCEPTED.
- Contour B: BLOCKED.

## Next critical-path mission

1. Reconcile the stale canonical Context Window and keep this audit addendum as current evidence.
2. Run the read-only Runner Resource Probe on canonical default once a supported, authorized workflow-dispatch route is available; retain the run ID and resource summary.
3. Reconcile PR #224 and #218 onto the current canonical SHA only after checking their complete diffs and governance; neither is currently merge-ready.
4. Implement a minimal authenticated, durable, non-dispatching task admission path on the canonical base, with audit/provenance and fail-closed behavior.
5. Only after admission + worker sandbox + quota ledger + credential boundary are tested, add a controller-gated provider execution smoke using one explicitly selected free credential. Never send all API keys to one job.
6. Qualify each independent account and Gemini role separately, recording account reference, model, quota limits, run ID and artifact digest without exposing credentials.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## Audit publication

- Draft PR #236: https://github.com/VlDMlNSh/developer-cloud-pool/pull/236
- PR head at creation: `756ca524e3bac47cd9b3d26599014e219740d573`, based directly on canonical `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd` (3 commits ahead, 0 behind).
- Exact-head workflow lookup returned no runs. This is a docs-only change and current workflow path filters do not require the application CI suite; CI for PR #236 is NOT RUN. No independent review yet.
