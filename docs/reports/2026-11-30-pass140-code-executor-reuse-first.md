# Pass 140 — CODE executor Reuse First and free-route qualification boundary

Date: 2026-11-30  
Status: VERIFIED (source/configuration review and upstream research); first CODE executor and free model route remain NOT QUALIFIED. Contour A remains BLOCKED / NOT ACCEPTED.

## Target and scope

- Repository: `VlDMlNSh/developer-cloud-pool`
- Target PR #188 head at start: `d4e93282b9b5d87909415d924ab9ac4923726063`
- Default branch `Основной`: `565404f84b6b86afb4dc2d8fa939341f42df6eca`
- Exact CI merge-result: `5bbf7d71d90be49ff9309f38a0bad36022e91a8e`
- Scope: refresh exact-head evidence; inspect DSH executor evaluation workflow and prior zizmor findings; compare mature OSS execution candidates; record an explicit reuse disposition and a safe next qualification boundary.
- No code/workflow/dependency change, package installation, model call, credential use, dispatch, executor launch, hosted D1 write, deployment, merge or production mutation.

## Repository and governance refresh

- PR #188 remains OPEN / DRAFT / UNMERGED; head `d4e93282b9b5d87909415d924ab9ac4923726063`; base `Основной` at `565404f84b6b86afb4dc2d8fa939341f42df6eca`; GitHub reports mergeable=true.
- PR formal reviews: 0. External/independent reviews remain DEFERRED by owner comment #6974279341 until Cloud Pool is operational. No review request was made.
- Default-branch `.github/workflows/next-event-controller.yml` fetch returned NOT_FOUND. Live issue_comment controller activation remains NOT RUN.
- Latest exact PR-head CI runs:
  - Pool Contract Validation run [46294364680](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46294364680), job `141444859805`: SUCCESS. Checked out exact merge-result `5bbf7d71d90be49ff9309f38a0bad36022e91a8e`; workflow YAML and pool contract checks passed; worker import graph passed; CLI tests 5/5 and contract tests 42/42.
  - Isolated D1 Ledger Proof run [46294364681](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46294364681), job `141444859566`: SUCCESS. Same merge-result; 9/9 files, 140/140 tests; Node 24.9.0.
  - Aggregate: 187/187 tests on the same merge-result SHA.
- The exact PR head is unchanged from these runs. The Context Window/report/checkpoint changes in this pass are documentation-only and do not change executable source or workflow behavior; path filters do not schedule CI for these report/checkpoint/context paths.

## DSH candidate review — current CODE executor candidate

Inspected `.github/workflows/dsh-runtime-evaluation.yml` at the target PR head (blob `df8a3788cd8ff4ba5c5b1009298f6bd81b80344d`).

Existing safety controls:
- `workflow_dispatch` only; `contents: read`; immutable Node setup action pin; runner timeout 12 minutes.
- Isolated `DSH_HOME` under runner temp; telemetry disabled; permission fallback read-only; no model/API credentials supplied.
- 6 GiB free-space preflight; 180-second process timeout; output/resource measurement; explicit no-model-call statement.
- This is a package/profile smoke test, not a qualified execution runtime.

Open issue:
- At line 61 it uses `npm install --prefix ... @deepseek-ai/dsh@0.2.1-rc.5` without a committed lockfile or an independently pinned tarball integrity. This is the existing zizmor `adhoc-packages` low finding. The package version is exact, but its transitive dependency resolution is not frozen by this workflow.
- The upstream project explicitly describes DeepSeek Harness as experimental developer-preview software that has not undergone a security audit. Its safety notice warns it can execute model-generated commands, load third-party plugins, and access network/process/files/credentials made available to it; permission controls do not guarantee isolation. This is a direct blocker for admitting it as a trusted CODE executor in the current pool.
- The official project is MIT-licensed. Its current release stream has moved beyond the pinned `0.2.1-rc.5` candidate (official `0.2.2-rc.5` release and newer npm prerelease versions are visible). Do not silently bump versions: each candidate needs exact tag, package tarball integrity, transitive lock, runtime compatibility and security review.
- The existing read-only profile smoke does not prove filesystem/network/process isolation against hostile prompts or plugins. It must not be promoted to a CODE executor based on startup success alone.

Disposition: **PILOT remains blocked; NOT QUALIFIED for CODE execution.** Keep the evaluation workflow manual, isolated, credential-free and no-model-call. Do not add package versions or run DSH on a privileged repository context until integrity and isolation evidence exist.

Upstream evidence:
- Official repository/license: https://github.com/deepseek-ai/deepseek-harness
- Official release list: https://github.com/deepseek-ai/deepseek-harness/releases
- Upstream safety notice: https://github.com/deepseek-ai/deepseek-harness/blob/master/SAFETY.md
- npm package/version history: https://www.npmjs.com/package/@deepseek-ai/dsh?activeTab=versions
- Prior reproducibility research on lockfile/integrity: https://github.com/aa2246740/dsh-skillhub/blob/main/pnpm-lock.yaml (secondary evidence only; not adopted as authoritative package provenance).

## Reuse First — alternative runtime candidates

### OpenHands — DEFER runtime; REUSE architecture patterns

- Repository: https://github.com/OpenHands/OpenHands
- MIT license; active project, official README describes a self-hosted Agent Canvas and Agent Server that can connect to local, Docker, VM or remote backends.
- Docker sandbox is the recommended isolation direction; the README explicitly warns that running without a sandbox gives the agent full filesystem access.
- Stronger architectural fit than a bare CLI for future multi-agent execution, workspace separation and remote backend control.
- Cost/compatibility blocker: a persistent Agent Server and Docker-capable host are required for always-on operation; OpenHands Cloud is a commercial option and is excluded. GitHub-hosted Actions runners are ephemeral and do not provide a persistent service endpoint. No authorized always-on free host has been qualified in this pass.
- Decision: reuse the sandbox/control-plane design concepts; defer runtime adoption until an approved free host and isolation contract are evidenced.

### SWE-agent / SWE-ReX — DEFER

- SWE-agent is MIT-licensed; official project documentation states most current development effort has moved to mini-SWE-agent and recommends mini-SWE-agent for new usage.
- SWE-ReX provides a sandboxed execution abstraction with Docker and remote backends; its upstream repository is MIT-licensed and the v1.4.0 release is documented.
- Strong fit for disposable execution backends, but it introduces a Python runtime, Docker/backend operational requirements and a separate agent framework. No demonstrated free persistent backend or permitted model route is currently available.
- Decision: defer runtime integration; revisit only if a concrete isolation/backend requirement cannot be met by a thinner executor and a free backend is proven.

## Free model route and executor status

- No provider/account/quota route was activated or tested in this pass.
- No free route is declared qualified from an inventory entry, npm/GitHub activity, or a package smoke test.
- Credential presence, account separation, quota domain, rate limits and free-tier eligibility remain NOT VERIFIED. No secret values were read.
- First CODE executor: NOT QUALIFIED.
- One permitted free model route: NOT QUALIFIED.
- Gemini roles: NOT RUN; no dispatch/controller bypass.
- The next proof must use a credential-free synthetic model adapter first, then separately verify provider/account/quota metadata without exposing secret values or making a provider call. Real model calls remain prohibited until route authorization and quota evidence pass.

## Security / governance / safety

- Existing zizmor findings remain open: `dangerous-triggers` high at `.github/workflows/next-event-controller.yml:4` and `adhoc-packages` low at `.github/workflows/dsh-runtime-evaluation.yml:61`. No suppressions added.
- Offline zizmor scan is advisory and does not provide a complete network-dependent audit.
- Owner sequencing remains: qualify first CODE executor + one permitted free route → approved integration/default-branch activation of trusted Issue #96 controller → hosted D1 admission, one-shot approval, leases/fencing, outbox and recovery → bounded self-review tasks.
- Independent/external reviews remain deferred until operational readiness by owner direction; final independent acceptance is still mandatory.
- No secrets read; provider calls 0; dispatches 0; executor launches 0; hosted D1 writes 0; deployments 0; merges 0; production mutations 0; paid resources 0.

## Metrics and maturity

- Pass 140 active engineering time: NOT MEASURED. Historical cumulative actual time: NOT MEASURED / NOT RECOVERABLE.
- Remaining estimate: 52–95 focused engineering hours, LOW–MEDIUM confidence; unchanged. This is a planning estimate, not elapsed-time accounting.
- CI evidence: 2/2 latest exact-head runs SUCCESS; 187/187 tests on merge-result `5bbf7d71d90be49ff9309f38a0bad36022e91a8e`.
- New code/dependencies/tests: 0 / 0 / 0. Documentation artifacts: report, checkpoint, Context Window.
- Maturity: Stage 2/7 — VERIFIED local integration proof; Stage 3 governance/runtime qualification BLOCKED.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.

## Next bounded pass

1. Inspect the exact CODE executor contract and decide the minimum isolated execution interface (task envelope, disposable workspace, network policy, output/artifact digest, teardown).
2. Compare mini-SWE-agent/SWE-ReX and OpenHands at immutable revisions; pin license, release, security and dependency evidence.
3. Establish a synthetic, no-provider-call executor test on GitHub-hosted runners with no secrets and read-only source checkout; measure startup, disk, peak RSS, timeout and cleanup.
4. Only after that proof, select a permitted free model route using explicit provider account/quota metadata; do not infer eligibility.
5. Keep PR #188 Draft/unmerged and the controller inactive until owner-directed operational sequence and all gates pass.

## Canonical links

- PR #188: https://github.com/VlDMlNSh/developer-cloud-pool/pull/188
- Context Window: https://github.com/VlDMlNSh/developer-cloud-pool/blob/feat/pass124-readonly-owner-next-controller-2026-11-28/docs/context/GITHUB-CONTEXT-WINDOW.md
- MediaHub canonical map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
