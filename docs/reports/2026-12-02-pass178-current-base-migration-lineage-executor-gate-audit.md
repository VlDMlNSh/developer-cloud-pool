# Pass 178 — Current-base migration lineage and executor gate audit

**Date/time:** 2026-12-02 19:42:38 Europe/Vilnius  
**Target default SHA:** 34e8c055d20874966382a9de1b0c4ed341a667d2  
**Working documentation branch:** docs/next-agent-pool-operating-model-2026-12-01  
**Working branch HEAD before this pass:** ec7dd37e5997f7058dbca45736002aee041bfce1

## Decision

- Live GitHub state reconciliation: **VERIFIED**.
- One bounded source-level migration/controller lineage audit: **SUCCEEDED**.
- Source/runtime changes: **NOT RUN**.
- Documentation update: **SUCCEEDED** on the working documentation branch only.
- Contour A: **BLOCKED / NOT QUALIFIED / NOT ACCEPTED**.
- Contour B: **DEFERRED**.

No production, runtime, security-boundary, provider, or governance setting was changed.

## Context provenance

Read first:
- Context Window, blob `64dc4d309adbe611c809a916bda28c942397706c`.
- Pass 177 report, blob `63dd8976cecf8aee64f65f069d9eadf614b5da57`.
- Pass 177 checkpoint, blob `ceb7237456bcc6ea1dc794d108eba38b0112a8b5`.

The Pass 177 next mission was the current-base file-overlap and migration-ownership audit across PR #111/#112/#114/#125 and #188/#218. This pass completed that bounded source-level audit.

## Canonical repository state

- Default branch: `Основной`.
- Current default HEAD: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Default branch metadata reports `protected=false`; the active repository ruleset is a separate control.
- Ruleset [#26550182 — Основной — verified](https://github.com/VlDMlNSh/developer-cloud-pool/rules/26550182) is ACTIVE and targets only `refs/heads/Основной`.
- Ruleset currently requires a pull request but **0 approving reviews**, no CODEOWNERS review, no extra approval for unattributed changes, and no required status-check contexts. Review-thread resolution, deletion restriction and non-fast-forward restriction are enabled. Allowed merge methods: merge, squash, rebase.
- Effective governance therefore remains insufficient for independent acceptance. No ruleset or branch-protection change was made.

### Default-branch runtime inventory

Verified present:
- Pool Contract Validation.
- Pool Supervisor (retired heartbeat only).
- Pool Worker (manual workflow that explicitly fails closed).
- DSH Runtime Evaluation (manual evaluation; no model call in the workflow).
- Runner Resource Probe (manual-only on default).

Verified absent from default:
- `.github/workflows/next-event-controller.yml`.
- `.github/workflows/next-event-controller-readonly.yml`.
- `.github/workflows/gemini-batch-dispatch-controller.yml`.
- `web/jarvis-dashboard/index.html`.
- `scripts/pool-worker.mjs`.
- `proofs/d1-ledger/src/worker.mjs`.

The default Pool Supervisor run [46771100235](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46771100235), job [143084507041](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46771100235/job/143084507041), succeeded only at “Verify legacy dispatch remains retired”. The checked-in supervisor script explicitly reports heartbeat-only operation. This is not a live controller or executor. The current value of `POOL_DISPATCH_ENABLED` was not read.

## Issues

All tracked control issues remain OPEN:
- [#1 Governance](https://github.com/VlDMlNSh/developer-cloud-pool/issues/1) — active ruleset still has zero required approvals and no required status contexts.
- [#22 Web Console](https://github.com/VlDMlNSh/developer-cloud-pool/issues/22) — no dashboard file on default; PR #24/#25 are unmerged prototypes.
- [#26 Provider routing and quota isolation](https://github.com/VlDMlNSh/developer-cloud-pool/issues/26) — account identity, independent quota domains and live routing remain NOT VERIFIED / NOT QUALIFIED.
- [#94 Four-agent dispatch](https://github.com/VlDMlNSh/developer-cloud-pool/issues/94) — latest owner direction records four isolated Gemini roles for eligible `/next` waves; no controller or dispatch is qualified.
- [#96 Owner-only /next admission](https://github.com/VlDMlNSh/developer-cloud-pool/issues/96) — intended control surface, but no trusted default-branch controller exists.
- [#140 Canonical D1 admission and lease proof chain](https://github.com/VlDMlNSh/developer-cloud-pool/issues/140) — governing integration tracker.

**Requirement drift:** Issue #94’s Pass 164 owner-direction comment says four Gemini roles are the requested supplementary lane for each eligible `/next`; Issue #140’s body still describes Claude Code + ECC + FCC as the first executor and Gemini as optional. Reconcile this wording in one owner-approved operating contract before freezing executor/profile policy. This pass did not infer provider-account identity from credential-slot names.

## PR state, branch divergence, exact-head CI and reviews

All listed PRs remain OPEN / DRAFT / UNMERGED. GitHub reports mergeable/clean for the listed PRs except #114, which reports mergeable=false. Formal independent review submissions: **0** for every tracked PR below. No PR is accepted.

| PR | Current head | Ahead / behind current default | Exact-head CI evidence |
|---|---|---:|---|
| [#24](https://github.com/VlDMlNSh/developer-cloud-pool/pull/24) | `7d3a34a1956c6a793f0bcc05ffaaf76c65c416e3` | 62 / 159 | [42982847600](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/42982847600), [42982847694](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/42982847694): SUCCESS |
| [#25](https://github.com/VlDMlNSh/developer-cloud-pool/pull/25) | `8f0c0c57cf24d476a27d456e80ffd1d8ced7ab85` | 29 / 159 | [42228269689](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/42228269689), [42228269676](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/42228269676): SUCCESS |
| [#30](https://github.com/VlDMlNSh/developer-cloud-pool/pull/30) | `ad9f9ac598a2414b5209b6923094b16be64630ae` | 35 / 159 | [42216422883](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/42216422883): SUCCESS on push; no PR-event run returned |
| [#31](https://github.com/VlDMlNSh/developer-cloud-pool/pull/31) | `5470fccbc4a5fe80a750f402d70d703757fc4c1d` | 36 / 159 | [42229917555](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/42229917555): SUCCESS |
| [#111](https://github.com/VlDMlNSh/developer-cloud-pool/pull/111) | `687196738782432797bf394f1342cb9df19f478f` | 4 / 16 | [43881396272](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/43881396272), [43881396386](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/43881396386): SUCCESS |
| [#112](https://github.com/VlDMlNSh/developer-cloud-pool/pull/112) | `c9a4c0ab2001f01a09632795283071c521e1c99d` | 3 / 16 | [43882090833](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/43882090833), [43882090867](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/43882090867): SUCCESS; event-admission job SKIPPED |
| [#114](https://github.com/VlDMlNSh/developer-cloud-pool/pull/114) | `ab9461eb84b14fe230918391d5212f19ca25592c` | 36 / 16 | [43935827741](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/43935827741), [43935827714](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/43935827714): SUCCESS |
| [#125](https://github.com/VlDMlNSh/developer-cloud-pool/pull/125) | `69398d497c8e9be3e9fe7241e4dc6d3bc2e4c973` | 57 / 16 | [44265881516](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/44265881516): SUCCESS |
| [#188](https://github.com/VlDMlNSh/developer-cloud-pool/pull/188) | `78d9c64ef515e5e36520578028014414daa54fb4` | 437 / 2 | [46502758854](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46502758854), [46502758901](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46502758901): SUCCESS |
| [#218](https://github.com/VlDMlNSh/developer-cloud-pool/pull/218) | `cebf5091e377fddf5243e300c892f4dcafe85810` | 457 / 2 | [46755599779](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46755599779), [46755599790](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46755599790): SUCCESS |
| [#219](https://github.com/VlDMlNSh/developer-cloud-pool/pull/219) | `ec7dd37e5997f7058dbca45736002aee041bfce1` | 55 / 0 | No exact-head workflow runs returned — NOT VERIFIED |
| [#221](https://github.com/VlDMlNSh/developer-cloud-pool/pull/221) | `2d85fc25bf4ea1e4dcaae6505dcb7e3addc904e3` | 5 / 0 | [46705817589](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46705817589): SUCCESS |
| [#222](https://github.com/VlDMlNSh/developer-cloud-pool/pull/222) | `7e2426700c5971db3c2c5773c5df087eaaa2b3c5` | 3 / 0 | [46710684406](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46710684406): merge-result CI SUCCESS; head-only proof NOT VERIFIED |
| [#223](https://github.com/VlDMlNSh/developer-cloud-pool/pull/223) | `0813cba0704c7b2af89291985039fe902e7008df` | 5 / 0 | [46716383419](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46716383419): merge-result CI SUCCESS; head-only proof NOT VERIFIED |
| [#224](https://github.com/VlDMlNSh/developer-cloud-pool/pull/224) | `6d905df79408f65df0e9bcaf28da8ac20a37c99f` | 5 / 0 | [46722543937](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46722543937), [46722543970](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46722543970): SUCCESS |

The #24/#25/#30/#31 candidates are substantially stale relative to default. #188/#218 are large stacked branches on an older base; green CI does not make them current-base or independently accepted. PR #219 is the documentation working branch, not canonical default.

## Completed source-level lineage audit

### 1. PR #111 versus PR #188 — same migration paths, divergent migration identity

The changed-file intersection contains 13 paths, including the D1 ledger README, validation workflow, package/configuration files, worker/test harness and migrations 0001–0005.

At the same path, migration 0001 differs:
- PR #111 blob `a80524ed839b63dd6483978118619495fa550877` constrains the profile to `dsh-headless-probe`.
- PR #188 blob `c14951239dfd6f93e20184f46373a8d13b62a69f` constrains the profile to `jarvis-code-sandbox-v1`.

PR #188 extends the same D1 ledger path through migration 0018, including API-attested source-comment receipts. This is a migration-ID/path collision, not two safely independent migrations. Do not merge #111 and #188 as separate branches or replay both histories. Select and document one canonical migration baseline, then port only missing semantics.

PR #188 README states the D1 package is local-only, not mounted in the product Worker, Hono console, production Supervisor/Worker workflows or any deployed service. Its Worker entrypoint is inert. Its Wrangler database IDs are placeholders; no hosted D1 resource is evidenced.

### 2. PR #114 versus PR #125 — stacked second admission package

The changed-file intersection contains five paths, including README, migration 0001, package metadata, admission adapter and tests. PR #125 is stacked on PR #114 and adds controller run-attempt binding to the same migration.

Both PRs use a separate `proofs/d1-admission` package and repeat logical table names such as pool approval ledger, tasks and task outbox. Its Wrangler config also uses a placeholder D1 ID. The README explicitly limits it to local Workers-runtime tests; it does not authenticate a live webhook, provide hosted D1, or authorize dispatch.

PR #125's GitHub Actions adapter still hardcodes the legacy `dsh-headless-probe` profile and refers to a controller workflow absent from default. PR #188's current ledger migration 0001 instead constrains `jarvis-code-sandbox-v1`. The two contracts cannot be composed without an explicit profile/authority migration. Do not deploy both local proof packages as competing ledgers.

### 3. PR #112 versus PR #188 — two Issue #96 event-controller candidates

The PRs have no changed-file path intersection, but each adds a distinct workflow triggered by a newly created `issue_comment` event for Issue #96. If both were merged, the same owner command could start two independent controller workflows. Select one canonical event ingress before activation.

PR #112's event-admission job was SKIPPED in its PR CI; only contract tests ran. PR #188's controller is a read-only collector: it verifies owner/event context and emits an envelope/digest/trusted-context plus false dispatch/authorization flags. It does not write D1 or dispatch children. The default branch still lacks either workflow.

### 4. PR #188 versus PR #218 — stacked integration candidate, not runtime

The changed-file intersection contains seven paths, including Pool Contract Validation, Context Window, D1 lease code/tests, backend attestation verifier and executor backend policy. PR #218 is based on PR #188, so the combined 457-commit branch must not be treated as a small independent patch.

PR #218's label-event resolver is a pure helper: it requires a complete timeline fixture but does not fetch GitHub timeline pages or persist a receipt. Its four-agent wave planner is also pure: it creates a bounded plan, has no provider/network/SDK access, and leaves dispatch and execution authorization false. This is not a deployed four-agent controller.

The prior Pass 166 timeout/TTL finding is corrected at source/test level in the current #218 candidate: effective child timeout is clamped to remaining campaign TTL and campaigns below the minimum child runtime are rejected. Test blob `91df3168ffaa2863055d5ec6754f02a9a707fffd` covers the 1800-second configured / 600-second remaining case and the minimum-TTL rejection. This closes that pure-plan defect in the candidate; it does not prove a real executor enforces the deadline.

## GitHub read-adapter path-segment fix

Branch `fix/github-read-adapter-path-segments-2026-11-06` exists at HEAD `dee17350864cb49e8c5dd41cf61859d77d3affca`, 38 ahead / 159 behind current default. It is two commits ahead of PR #31 and changes only:
- `src/github-read-adapter.js` (+5 / -2);
- `tests/github-read-adapter.test.js` (+9).

The branch adds explicit rejection of owner/repository dot segments (including `.` and `..`) and a negative test. PR #31's adapter only applies the slug regex and does not reject dot segments. This is a useful narrow source correction, but the fix branch has no PR and no exact-head push CI runs were returned. Its current head is unqualified; port the minimal two-file diff onto a clean current-default branch and test that exact head before any merge consideration.

## Runner and executor evidence

- SentinelX read-only inventory: 0 connected hosts, 1 offline, 2 user-disabled. No host command was run; no host was re-enabled or provisioned.
- Issue #140 Pass 173 records the GitHub-hosted runner probe: 4 vCPU, about 14 GiB RAM, 145 GiB root filesystem; /dev/kvm exists but the runner user lacks read/write access; Firecracker jailer is absent. Firecracker/microVM execution remains NOT QUALIFIED.
- PR #224's existing read-only probe and contract jobs succeeded; this pass did not launch or rerun Resource Probe.
- No approved online executor, live controller, durable hosted D1 receipt path, provider routing/quota isolation, running web UI or persistent workspace/restore path is evidenced.

## Zizmor and governance

Issue #94 still records HIGH `dangerous-triggers` on the issue_comment controller. A successful advisory scanner step in CI is not evidence that the finding is absent, especially where the report describes advisory/no-exit-code behavior. Treat the HIGH as unresolved until a fresh, explicit finding report and independent review exist.

Ruleset #26550182 is active but has zero required approvals and no required status contexts. Formal review submissions are zero on all tracked PRs. CI success is not independent review, runtime evidence or acceptance.

## Actions and immutable evidence

Completed:
1. Read Pass 177 Context Window, report and checkpoint.
2. Revalidated current default, Issues, PR metadata, branch divergence, exact-head workflow runs/jobs, review submissions, ruleset details and default workflow inventory.
3. Completed the source-level migration/controller overlap audit described above.
4. Read the read-adapter path-fix branch and compared it with PR #31.

No code files were changed. No local tests were run. No workflow was started. No dispatch, agent, DSH, Resource Probe, provider/model call, secret read, hosted D1 write, deployment, merge, or governance mutation occurred.

Metrics:
- Qualified production executors: 0.
- Live tasks evidenced: 0.
- Queue latency, throughput, recovery time, quota utilization and cost per successful task: NOT MEASURED.
- Actual engineering time: NOT MEASURED.

## Next bounded step

On a clean branch from immutable default SHA `34e8c055d20874966382a9de1b0c4ed341a667d2`, prepare one canonical integration decision map:
1. choose one D1 migration lineage and retire the duplicate admission package from the integration path;
2. choose one Issue #96 event workflow and eliminate duplicate triggers;
3. reconcile the executor profile and four-agent operating-model wording;
4. remediate and explicitly report the Zizmor HIGH finding;
5. port the two-file read-adapter dot-segment fix to a clean base and run exact-head CI.

Do not merge, enable dispatch, provision hosted D1, run providers, or start an executor in that step. Contour A remains BLOCKED until UI, controller, durable state, executor lifecycle, routing/quota isolation, governance and independent acceptance are evidenced. Contour B remains DEFERRED.
