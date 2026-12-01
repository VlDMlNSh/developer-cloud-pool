# Pass 139 — live revalidation and controller-to-D1 trust-boundary audit

Date: 2026-11-29 19:42:36 Europe/Vilnius  
Contour: A only  
Status: VERIFIED (live GitHub audit and bounded source review); exact-head CI SUCCEEDED; controller-to-D1 runtime composition BLOCKED / NOT RUN; independent review NOT VERIFIED; Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.  
Documentation target: `docs/engineering-excellence-2026-11-23` (PR #169 OPEN / DRAFT / UNMERGED; documentation branch only, not canonical).

## 1. Immutable targets and current repository state

- Repository: https://github.com/VlDMlNSh/developer-cloud-pool
- Default branch: `Основной`.
- Canonical HEAD: `565404f84b6b86afb4dc2d8fa939341f42df6eca`.
- Default tree: `0e473eee69b3c799a4ba5284103d3ca30e1bcae8`.
- Default branch metadata reports `protected=false`; the detailed branch-protection endpoint returned HTTP 403, so classic branch-protection details remain NOT VERIFIED.
- Repository is public and not archived.
- Open Issues: 17.
- Open PRs: 144 (100 records on page 1 and 44 on page 2).
- Default combined commit statuses: empty.
- Current repository Actions query returned 2,669 workflow runs; the first 100 recent records contained four default-branch runs, all Pool Supervisor retired-heartbeat runs.

Default branch still contains exactly five workflows:
- `.github/workflows/dsh-runtime-evaluation.yml` — blob `df8a3788cd8ff4ba5c5b1009298f6bd81b80344d`.
- `.github/workflows/pool-contract-validation.yml` — blob `d6a4e62c1521d09df7835a8a1b918dc83e079504`.
- `.github/workflows/pool-supervisor.yml` — blob `3942189fc338b73b39627706ea001e1b87dc0ed8`.
- `.github/workflows/pool-worker.yml` — blob `6833692c45bbb0b6f7bf31c068a30888c53f5471`.
- `.github/workflows/runner-resource-probe.yml` — blob `3b925d2ff7db77b669a1056b6ec04d4028640edf`.

Default-branch Contents reads returned 404 for:
- `.github/workflows/next-event-controller.yml`;
- `proofs/d1-ledger`;
- `web`.

The repository-wide Actions query for `event=issue_comment` returned `total_count=0`. No live owner /next controller event was observed.

Latest default-branch Supervisor run:
- Run [46284782054](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46284782054), created 2026-11-29T16:34:33Z, exact default HEAD above.
- Job 141414829315, “Verify legacy dispatch remains retired”, SUCCESS.
- Steps were checkout of trusted supervisor code and enforcement of retired legacy dispatch state. This is a retired heartbeat, not worker execution or dispatch qualification.
- Current `POOL_DISPATCH_ENABLED` metadata/value was not read: NOT VERIFIED. No secret or variable value was read.

## 2. Issues and newly observed work

Priority Issues remain OPEN:
- [#1 Governance](https://github.com/VlDMlNSh/developer-cloud-pool/issues/1), updated 2026-11-18T16:35:57Z.
- [#22 Protected read-only web console](https://github.com/VlDMlNSh/developer-cloud-pool/issues/22), updated 2026-11-17T10:48:23Z.
- [#26 Account-isolated routing and quota ledger](https://github.com/VlDMlNSh/developer-cloud-pool/issues/26), updated 2026-11-17T10:48:27Z.
- [#96 Owner-only /next](https://github.com/VlDMlNSh/developer-cloud-pool/issues/96), updated 2026-11-18T09:19:29Z.
- [#140 Canonical D1 admission/lease proof chain](https://github.com/VlDMlNSh/developer-cloud-pool/issues/140), updated 2026-11-28T17:02:03Z.

Newer open Issues include #172 (Claude Code-first executor and runner lifecycle qualification) and #173 (Jarvis multi-layer roadmap). They do not replace the Contour A acceptance gates. #22 remains unimplemented on default; #26 remains NOT QUALIFIED because no live account-isolation, routing, quota or provider-call evidence was produced.

## 3. Priority PRs #24/#25/#30/#31

All remain OPEN / DRAFT / UNMERGED. All four have zero formal review submissions.

| PR | Current head | Ahead / behind default | Exact-head CI |
|---|---|---:|---|
| [#24](https://github.com/VlDMlNSh/developer-cloud-pool/pull/24) | `7d3a34a1956c6a793f0bcc05ffaaf76c65c416e3` | 62 / 157 | 2 SUCCESS |
| [#25](https://github.com/VlDMlNSh/developer-cloud-pool/pull/25) | `8f0c0c57cf24d476a27d456e80ffd1d8ced7ab85` | 29 / 157 | 2 PR runs SUCCESS |
| [#30](https://github.com/VlDMlNSh/developer-cloud-pool/pull/30) | `ad9f9ac598a2414b5209b6923094b16be64630ae` | 35 / 157 | 1 push run SUCCESS; no PR-triggered run |
| [#31](https://github.com/VlDMlNSh/developer-cloud-pool/pull/31) | `5470fccbc4a5fe80a750f402d70d703757fc4c1d` | 36 / 157 | 1 SUCCESS |

Exact-head run/job evidence:
- #24 Pool Contract [42982847600](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/42982847600), job 130397061861, SUCCESS; OpenAPI [42982847694](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/42982847694), job 130397062519, SUCCESS.
- #25 Pool Contract [42228269689](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/42228269689), job 127927220340, SUCCESS; Hono prototype [42228269676](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/42228269676), job 127927219846, SUCCESS.
- #30 synthetic OAuth compatibility [42216422883](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/42216422883), push event, job 127887461269, SUCCESS. Exact-head PR-triggered run: none returned.
- #31 Hono prototype [42229917555](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/42229917555), job 127932882432, SUCCESS.

All four still share old ancestry (157 commits behind current default). Their successful historical checks are not current-base qualification, independent acceptance, or runtime proof.

## 4. PR #188 — current controller candidate

[PR #188](https://github.com/VlDMlNSh/developer-cloud-pool/pull/188):
- OPEN / DRAFT / UNMERGED; `mergeable=true` is not governance approval.
- Branch: `feat/pass124-readonly-owner-next-controller-2026-11-28`.
- Current HEAD: `12a78080ef7b6eb76c989cf919b429d2c94b9a5b`.
- Base SHA: current default `565404f84b6b86afb4dc2d8fa939341f42df6eca`.
- Compare: 295 ahead / 0 behind; 295 commits; 116 changed files; +14,247 / -16.
- Formal reviews: 0. Inline review threads: 0.
- Current exact-head CI:
  - D1 [run 46230803548](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46230803548), head SHA exactly `12a780...`, job 141245932784, SUCCESS. Checkout, pinned Node, lockfile install, inert Worker check and local D1 migration/authority tests all succeeded. Numeric test total is NOT VERIFIED; do not inherit an older count.
  - Pool Contract [run 46230803573](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46230803573), same exact head, job 141245940382, SUCCESS. Checkout, dispatch-disabled assertion, YAML parsing and contract validation all succeeded.
- Since Pass 138 target `50fe4a673afff5386f3076831ffaa5b606b64068`, exactly three commits were added; compare shows only three documentation files changed. No source/workflow change occurred in that interval.

### Bounded source review

Read immutable files from PR #188:
- Controller workflow `.github/workflows/next-event-controller.yml`: blob `e8c673349a1ad1ebbc5616fd9541dc38986f4969`.
- Controller script `scripts/owner-next-controller.mjs`: blob `67586b5bbfe948e4cdb3a714529494c77dd57182`.
- API collector `scripts/owner-next-api-envelope.mjs`: blob `ffe88af1f6edfc08255c49a641b5811afc66d882`.
- Envelope verifier `proofs/d1-ledger/src/owner-next-envelope.mjs`: blob `594ef6611f1bc53d0deb4fa1ccd0c6ec077ff55a`.
- D1 adapter `proofs/d1-ledger/src/github-next-event.mjs`: blob `af12b9113de5f67d0242ef19f57c2d6b999270a3`.
- D1 Worker `proofs/d1-ledger/src/worker.mjs`: blob `5429e1abb2049a63562fa411b0d3b041f2f8276b`.
- Integration test `proofs/d1-ledger/test/github-next-event.integration.test.ts`: blob `ecf4b627b87c15a5c061d155e616ef2268e2fe36`.
- Worker import graph checker: blob `28fb721a3a62ee12cf1e330d3498b1f1708a2bc6`.
- D1 validation workflow: blob `d0aa9defb3b2abd34e1ac3abed8c2d5ec5c09741`.

Confirmed positive controls:
1. Controller trigger is only `issue_comment: created`; exact repo, Issue #96, top-level issue, exact body `/next`, numeric owner ID and OWNER association are required.
2. Workflow permissions are read-only: contents/issues/actions. Actions are pinned by immutable commit SHA; checkout uses `github.workflow_sha` and disables persisted credentials.
3. Collector separately checks event payload, runner environment, GitHub API repository/issue/comment/run/workflow metadata, default ref, workflow bytes and Git blob SHA. It binds workflow file read to `GITHUB_WORKFLOW_SHA` and keeps `dispatch=false` / `executionAuthorized=false`.
4. Raw webhook payload and runner environment are used to derive the independent Actions context; the context mapper does not copy values from the API envelope.
5. The local integration test uses a collector-backed fixture, mocked GitHub API responses and local D1 binding to exercise the attested adapter and durable receipt/replay path.

### Blocking integration and trust findings

1. **No production workflow-to-D1 path.** The actual controller workflow has one `collect` job. It emits envelope/digest/trusted-context outputs but has no D1 adapter call, D1 binding, downstream consumer or receipt read-back.
2. **The Worker is deliberately inert.** Its fetch handler returns 404. The import-graph checker explicitly forbids the controller/API/D1 event adapter modules from the Worker import graph. The local D1 integration test is a test harness, not a live workflow-to-D1 runtime.
3. **API-only envelope fields are not independently cross-checked at the D1 verifier boundary.** `verifyOwnerNextEnvelopeForActions` cross-checks webhook/runner event and run fields, then validates and hashes the envelope. It does not independently bind `issueNodeId`, `commentNodeId`, `workflowId`, `workflowState` or `workflowFileBlobSha` to a trusted API read-back or keyed attestation at that boundary. These fields are shape-checked and included in an unkeyed SHA-256 digest; a digest is not a signature.
4. Existing adversarial test at line 519 changes `commentNodeId` while retaining the old digest and expects `ENVELOPE_DIGEST_MISMATCH`. No corresponding test was found that substitutes an API-only field and recomputes the digest. This leaves the recomputed-digest substitution case NOT VERIFIED and is a source-level security blocker.
5. Therefore Pass 125 local collector-to-adapter tests do not establish an independently authenticated production D1 boundary or a same-run live controller. No live event or hosted D1 operation was performed.

The controller is currently an event collector/provenance prototype, not a live D1-backed controller. Keep PR #188 DRAFT and unmerged.

## 5. GitHub Read Adapter path-segment branch

- Branch exists: `fix/github-read-adapter-path-segments-2026-11-06`.
- Current branch ref SHA: `dee17350864cb49e8c5dd41cf61859d77d3affca`.
- Compare with default: 38 ahead / 157 behind; 19 changed files.
- Exact-head Actions query: 0 runs.
- Search for an associated open PR returned no result.
- Do not transplant this stale branch wholesale; if still needed, extract only a minimal path-segment patch from current default with focused tests.

## 6. Documentation branch and drift

Working documentation branch:
- PR #169 OPEN / DRAFT / UNMERGED.
- Pre-update HEAD: `bcf75c994c0f0626247a3696883a9651a07c9ab9`.
- Compare with current default: 280 ahead / 2 behind; 123 changed files.
- Exact-head Actions runs: 0. Formal reviews and inline threads: 0.
- It remains documentation-only and is not canonical.

The PR #188 branch contains Pass 138 report/checkpoint, but its Context Window still says Pass 136. The separate PR #169 Context Window/report chain still stopped at Pass 121. This is documented drift; Pass 139 updates the unified Context Window, report and checkpoint on PR #169 only. PR #188 code/runtime files are not changed by this documentation update.

## 7. Governance

Ruleset [#26550182](https://github.com/VlDMlNSh/developer-cloud-pool/rules/26550182):
- Enforcement ACTIVE; exact selector `refs/heads/Основной`.
- Pull request required.
- Required approvals: 0.
- CODEOWNERS review: disabled.
- Required status-check rules: none.
- Last-push approval: disabled.
- Review-thread resolution: required.
- Bypass actors: none.
- Deletion and non-fast-forward restrictions enabled.

The classic branch-protection endpoint returned 403; detailed classic settings remain NOT VERIFIED. An active ruleset with zero required approvals is not independent acceptance. No ruleset or branch-protection change was made.

## 8. Runtime, executor and safety status

| Component | Status |
|---|---|
| Default owner /next workflow | NOT FOUND |
| Live issue_comment runs | 0 |
| PR #188 controller | Draft / collector-only |
| D1 production binding/receipt | NOT VERIFIED / NOT RUN |
| Web Console on default | NOT IMPLEMENTED |
| Pool Worker execution | NOT QUALIFIED |
| DSH runtime | NOT RUN |
| Resource Probe | NOT RUN |
| Runner online/availability state | NOT VERIFIED (no safe read evidence retrieved) |
| Account isolation / provider routing / quotas | NOT QUALIFIED |
| Independent security review | NOT VERIFIED |
| Contour A | BLOCKED / NOT ACCEPTED |
| Contour B | DEFERRED |

No secrets, tokens, API keys, secret values or provider credentials were read. No workflow was launched or rerun; no dispatch, agent, DSH, Resource Probe, provider/model call, hosted D1 write, deployment, merge, production mutation or governance change occurred.

Metrics:
- Source/workflow/runtime changes: 0.
- Documentation artifacts: 3 (report, checkpoint, unified Context Window).
- Exact-head PR #188 CI: 2/2 SUCCESS.
- Current-head numeric test totals: NOT VERIFIED.
- Local tests: NOT RUN.
- Active engineering time: NOT MEASURED.
- Paid resources and production actions: 0.

## 9. Next bounded step — Pass 140

1. Do not merge PR #188 in its current 295-commit / 116-file form.
2. Owner-controlled governance action: require at least one approving review in Ruleset #26550182, then re-read the effective ruleset. This pass does not change it.
3. Prepare one narrow, current-default-based security correction: add adversarial tests that alter each API-only field and recompute the envelope digest; ensure the D1 trust boundary rejects substitutions using independently trusted provenance rather than an unkeyed checksum alone.
4. Keep the controller explicitly collector-only until a real, least-privilege same-run D1 consumer and durable receipt read-back are implemented and reviewed. Do not activate the workflow merely to test it.
5. Obtain independent security review of an exact immutable head after governance is effective; exact-head CI is not a substitute.

Contour A remains BLOCKED / NOT ACCEPTED. Contour B remains DEFERRED.
