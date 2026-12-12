# Pass 316 — clean-base D1 ledger integration and exact-head qualification

Date: 2026-12-12
Status: VERIFIED — isolated local Workers/D1 proof on current canonical base.
Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Frozen execution contract

- Repository: `VlDMlNSh/developer-cloud-pool`
- Canonical branch: `Основной`
- Target/base SHA: `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`
- Working branch: `integration/pass316-d1-ledger-current-base-2026-12-12`
- Implementation SHA: `4f96464b7b2aeb11bcac3e754c601542ee4396ee`
- PR: #257 (OPEN / DRAFT / UNMERGED)
- Scope: port the pre-existing isolated D1 ledger proof as one coherent migration lineage onto the current default SHA; enable its local CI workflow for PR validation against the canonical branch.
- Prohibited: hosted D1 writes, deployment, provider calls, dispatch, secret access, production changes, merge, or paid fallback.

## Work completed

PR #257 adds the existing isolated D1 ledger proof package to a clean-base branch. The implementation is a single commit whose sole parent is the frozen canonical target SHA.

Files changed: 44 (43 proof/package/source/test files plus the validation workflow). The package contains migrations 0001–0018 and the associated adapters, test suite and inert Worker entrypoint.

Migration sequence, as documented and tested:
- 0001–0005: approval ledger, task claim/outbox, logical task identity, immutable attempts and reconciliation queue.
- 0006–0010: attempt projection outbox, bounded delivery/retries, monotonicity and immutable identities, at-most-once comment state.
- 0011–0013: executor identity, atomic qualified admission and SQL binding hardening.
- 0014: SQL-level lease/fencing guards.
- 0015: issuer-bound reconciliation decisions.
- 0016: disable the retired claim write path.
- 0017–0018: GitHub /next source-comment receipt and API-attested receipt.

The integration workflow now runs on pull requests targeting `Основной` when D1 proof files, scripts or that workflow change. It checks out the exact tested SHA without persisting Git credentials, audits the workflow using pinned zizmor, installs exact lockfile dependencies, checks the Worker entrypoint and runs the local Workers/D1 suite.

## Exact-head verification

Both GitHub Actions checks ran against exactly `4f96464b7b2aeb11bcac3e754c601542ee4396ee`:

- Isolated D1 Ledger Proof — run [48989369090](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48989369090), job [150680110485](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48989369090/job/150680110485): SUCCESS.
- Pool Contract Validation — run [48989368849](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48989368849), job [150680109730](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48989368849/job/150680109730): SUCCESS.

D1 job evidence:
- Node.js 24.9.0.
- Exact lockfile install: `npm ci --ignore-scripts --no-audit --no-fund`.
- Worker syntax check: `npm run check` SUCCESS.
- Workers-runtime D1 tests: 9/9 files, 140/140 tests SUCCESS.
- Test output includes 20 lease/fencing tests and 7 migration-upgrade tests.
- zizmor 1.33.1: “No findings to report.”

Pool Contract evidence:
- All 6 workflow YAML files parsed.
- Existing pool security validator returned `POOL_CONTRACT_VALIDATION=PASS`.
- Legacy worker remains inert and credential-free.
- Legacy supervisor remains read-only and cannot dispatch even if the retired variable is set.
- Dispatch gate step succeeded with the variable disabled or unset.

Read-back verified the PR file list, commit parent, check-run SHA, check conclusions, and test/job steps. Formal PR reviews: 0. Review threads: 0.

## Reuse-first decision

- **ADAPT / REUSE:** the existing Cloudflare Workers Vitest integration and isolated D1 proof package; keep exact pinned development dependencies and existing migration/adapter design rather than rebuilding the ledger.
- `@cloudflare/vitest-plugin@1.4.7` is MIT-licensed and already pinned in the lockfile. npm currently lists a newer 1.11.1 release; no version upgrade was included because the pinned version passed the exact-head Workers-runtime suite and an upgrade would be an independent compatibility change.
- Vitest 4.1.12 is MIT-licensed and its release is signed. No new runtime orchestration dependency was introduced.
- Cloudflare D1's documented `batch()` contract runs prepared statements in order in one SQLite transaction and commits them together; this supports the local atomic-admission proof, but does not prove a hosted deployment or production isolation.
- Durable Objects were not introduced as a second global queue/ledger. They remain a potential complementary primitive only where per-entity coordination is later justified.

## Security / runtime boundary

- The D1 Worker entrypoint remains deliberately inert and returns HTTP 404. This PR does not expose a production API.
- All existing proof adapters return `dispatch:false` and `executionAuthorized:false`; no job dispatch or model execution path was enabled.
- Executor authentication, issuer verification and trusted clock are injected trust boundaries in the local proof; synthetic tests do not qualify a real identity provider, issuer or authenticated runtime.
- Tests use synthetic local data in the Cloudflare Workers/Miniflare runtime. They do not connect to hosted D1.
- No secret values were read. No repository secrets or variables were inspected.
- No model/provider call, Gemini controller dispatch, Claude live route, hosted D1 write, deployment, merge or production mutation occurred.
- Cloudflare preview D1 account inventory from Pass 315 remains: database exists with zero tables; no Worker scripts or Durable Object namespaces were deployed. No writes made. Free-plan limits and remaining quota: NOT VERIFIED.

## What this proves — and does not prove

**Proved:** one coherent D1 ledger migration package can be placed on the current canonical code base; its local Workers-runtime migration, admission, lease/fencing and reconciliation tests pass; the PR validation workflow is active and checks exact PR SHA.

**Not proved:** hosted D1 state or transaction behavior, trusted live owner-event/controller → attestation → D1 wiring, authenticated deployed executor, lease renewal/recovery across real runner loss, durable workspace/artifact persistence, provider route/account/quota, web console, mobile/desktop E2E, independent review, or end-to-end Cloud-First Jarvis operation.

This is therefore a qualified local proof slice, not an operational Cloud Development Pool and not Contour A acceptance.

## Metrics

- D1 integration package: 18 ordered migrations.
- Exact-head tests: 140/140 across 9 files.
- Exact-head CI: 2/2 SUCCESS.
- Workflow static/security checks: SUCCESS; zizmor reports no findings.
- PR formal reviews: 0.
- Production/deployed executors qualified: 0 from this pass.
- Gemini agents: NOT RUN.
- Live Claude/provider tasks: NOT RUN.
- Durable runner-loss E2E: NOT RUN.
- Measured engineering time: NOT MEASURED.
- No defensible remaining-hours estimate produced.

## Next critical-path step

Compose the current default read-only owner /next event attestation with this D1 package behind a genuinely authenticated observer-only API boundary. Before any live task execution, add an end-to-end local test proving owner event → verified envelope → single atomic admission/receipt → task/attempt identity, while keeping dispatch and execution authorization false. Then qualify hosted D1 and a least-privilege read-only preview separately.

## Evidence

- PR #257: https://github.com/VlDMlNSh/developer-cloud-pool/pull/257
- Isolated D1 run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48989369090
- Pool Contract run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48989368849
- Source candidate PR #228: https://github.com/VlDMlNSh/developer-cloud-pool/pull/228
- Issue #172: https://github.com/VlDMlNSh/developer-cloud-pool/issues/172
- Issue #140: https://github.com/VlDMlNSh/developer-cloud-pool/issues/140
- Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## Internal code-review finding — pre-runtime security blocker

**HIGH (conditional; blocks production/controller wiring, not the current inert local proof): legacy non-attested source-comment receipt path remains available.**

Evidence on exact PR #257 head:
- `proofs/d1-ledger/src/github-next-event.mjs` exports both `admitGitHubNextEvent` (legacy context-only path) and `admitGitHubNextAttestedEvent` (API-attested path).
- Migration `0018_api_attested_source_comment_receipts.sql` has a `BEFORE INSERT` guard that accepts either API-attested v1 fields OR the all-empty sentinel tuple (`attestation_schema=''`, `attestation_version=0`, empty API provenance columns).
- That empty sentinel clause preserves old rows for read compatibility, but because it is an INSERT trigger it also permits creation of new non-attested receipts through the legacy adapter.
- The legacy adapter accepts a context object with GitHub Actions identity fields; it does not perform the v1 serialized-envelope/API attestation verification. The local integration tests exercise this path.

Current impact boundary:
- PR #257's Worker entrypoint is inert (404), no deployed Worker or production callsite exists, and the package README explicitly says it is local-only. There is no present deployed ingress established by this PR.
- However, future controller/runtime wiring that imports the legacy function could record a source-comment receipt without the API-attested v1 contract.

Required before runtime/controller integration:
1. Remove or isolate the legacy admission export from the production import surface (or make it unconditionally deny before admission).
2. Preserve historical blank-sentinel rows as readable data, but make new INSERTs require `cloud-pool.owner-next.api-attestation` v1 with complete provenance fields.
3. Add a regression test proving new non-attested receipt insertion is rejected while historical blank rows remain readable.
4. Re-run all 19-migration upgrade and full Workers/D1 suites on exact head; do not enable dispatch.

This finding is not silently treated as resolved by the 140 passing tests; those tests currently include the compatibility path. No code change was made to PR #257 in this pass.
