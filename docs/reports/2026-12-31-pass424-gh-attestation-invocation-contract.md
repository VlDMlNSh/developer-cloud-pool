# PASS424 — GitHub CLI attestation invocation contract

Date: 2026-12-31  
Status: **IMPLEMENTATION SUCCEEDED / EXACT-HEAD PUSH CI VERIFIED / TRUSTED CONTEXT AND REAL ATTESTATION NOT VERIFIED**  
Contour: A only  
Dispatch and execution authorization: disabled

## 1. Frozen inputs and scope

- Target PASS423 SHA: `9e80ca824aff5f4b23230cdfd446f0508b89b243`.
- Canonical `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- PASS424 branch: `security/pass424-gh-attestation-invocation-contract-2026-12-31`.
- Tested exact-head SHA: `a3593b227850ef6dc8cd88a8b4b186f14af66ec2`.
- Scope: add an argv-only, fail-closed wrapper for the reviewed `gh attestation verify` CLI contract; adversarial tests; contract validator and CI wiring.
- Out of scope: archive download/install, authenticated expected-context derivation, artifact acquisition, OIDC signing, live attestation, replay state, dispatch, merge and deployment.

## 2. Reuse First

### REUSE — GitHub CLI

- Selected official GitHub CLI `v2.108.0`, tag commit `2f28d66fec4786d7e0fe6e549407932b73435b81`.
- Linux amd64 release asset: `gh_2.108.0_linux_amd64.tar.gz`.
- Release asset SHA-256 pin already established in PASS423: `09e70fd99387e52be0194131aafbac111d3404970ccc0a936f77654bba5f691e`.
- Official CLI documentation confirms the verification selectors used here: `--repo`, `--signer-workflow`, `--signer-digest`, `--source-digest`, `--source-ref`, `--predicate-type`, `--cert-oidc-issuer`, `--deny-self-hosted-runners`, and `--format json`.
- Sources: https://cli.github.com/manual/gh_attestation_verify and https://github.com/cli/cli/releases/tag/v2.108.0
- GitHub documents reusable-workflow signer verification and the distinction between caller repository and signer workflow: https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/increase-security-rating

### ADAPT

- PASS423 remains the post-cryptographic policy adapter.
- PASS419 remains the immutable trusted-runner proof boundary.
- No second signature/DSSE/Rekor implementation was added.

### BUILD

Added a small project-specific invocation adapter only; no external dependency was introduced.

## 3. Implemented files

Added:
- `scripts/attestation-verify-invocation.mjs`
- `scripts/attestation-verify-invocation.test.mjs`

Updated:
- `scripts/validate-pool-contract.mjs` — static assertions for argv-only execution, bounded output, fail-closed behavior and no-authority output.
- `.github/workflows/pool-contract-validation.yml` — PASS424 branch push path and dedicated test invocation. Workflow permissions remain read-only.

### Invocation contract

- Constructs a fixed argument vector; does not use a shell.
- Pins repository to `VlDMlNSh/developer-cloud-pool`.
- Pins signer workflow to `VlDMlNSh/developer-cloud-pool/.github/workflows/pass419-trusted-runner-proof.yml`.
- Requires exact signer SHA, source repository SHA and case-sensitive source ref.
- Pins the PASS423 project predicate type and GitHub OIDC issuer.
- Requires GitHub-hosted runners through `--deny-self-hosted-runners`.
- Requires exact CLI version/archive digest through PASS423's existing pin assertion.
- Uses an 8 MiB stdout/stderr process buffer and a minimal child environment containing only PATH, HOME and GH_TOKEN.
- Does not return stderr or reflect it in process errors.
- Non-zero exit, signal, spawn failure or empty stdout are hard failures.
- Returned metadata always preserves `authority=NONE`, `provenanceStatus=NOT_VERIFIED`, `dispatch=false`, `executionAuthorized=false`.

## 4. Exact-head CI evidence

- Run [53028235463](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53028235463) — COMPLETED / SUCCESS at exact branch HEAD `a3593b227850ef6dc8cd88a8b4b186f14af66ec2`.
- Validation job [164197966181](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53028235463/job/164197966181) — SUCCESS.
- Pool contract validator: `POOL_CONTRACT_VALIDATION=PASS`.
- PASS423 consumer policy suite: 22 PASS / 0 FAIL / 0 skipped.
- PASS424 invocation suite: 8 PASS / 0 FAIL / 0 skipped.
- All 8 workflow YAML files parsed successfully.
- Trusted runner proof and browser smoke jobs were SKIPPED on this push event; no claim of trusted-runner execution is made.
- PR #304 is OPEN/DRAFT/UNMERGED, mergeable true at last read, 0 formal reviews. It is a cumulative validation PR against canonical `Основной` so the existing canonical-base PR workflow can run. It contains the PASS421→PASS424 stack; do not treat it as an isolated merge candidate.

## 5. Governance and current refs

- PR #299: OPEN/DRAFT/UNMERGED, no formal reviews.
- PR #301: OPEN/DRAFT/UNMERGED, no formal reviews.
- PR #302: OPEN/DRAFT/UNMERGED, no formal reviews.
- PR #303: OPEN/DRAFT/UNMERGED, no formal reviews.
- PR #304: OPEN/DRAFT/UNMERGED, no formal reviews.
- Ruleset #26550182 ACTIVE on canonical `Основной`; pull request required, deletion/non-fast-forward prohibited, conversation resolution required, but configured approval count is 0 and no required status checks are defined. No bypass actors; current-user bypass never.
- Gemini controller is absent from canonical workflow path: Gemini dispatch NOT RUN.
- SentinelX recheck: 0 connected, 8 offline, 3 disabled; Free plan, one active slot. Capabilities query returned agent_offline, so host capabilities/allowlists are NOT VERIFIED. Executor dispatch NOT RUN.
- Cloudflare writes/deployments remain blocked by previously observed account identity mismatch.
- No secrets were read, no OIDC/attestation write permissions added, no D1 operation, no production mutation, no merge or deployment.

## 6. Residual qualification gaps

This pass does **not** close the attestation trust chain:
1. The wrapper receives the archive SHA-256 and CLI version as caller-supplied values; it does not itself download bytes, hash the archive, install the binary or read back `gh --version`.
2. Expected repository/event/PR/source/run context is not independently derived from authenticated GitHub event/API data.
3. The evidence artifact is not acquired from a trusted run and its inner JSON digest is not computed here.
4. No real attestation was generated or verified; actual certificate extension mapping, signer SAN, source digest/ref and run invocation URI/attempt remain NOT VERIFIED.
5. The wrapper is candidate-side code and is not yet incorporated into a newly reviewed immutable trusted reusable workflow revision.
6. No atomic replay ledger or authority-bearing dispatch path exists.
7. PR governance still lacks mandatory independent approval and required status checks.

Accordingly, PASS424 status is implementation SUCCEEDED and exact-head push CI VERIFIED; cryptographic integration, provenance, execution and Contour A acceptance remain NOT VERIFIED / NOT ACCEPTED.

## 7. Metrics and next step

- Changed files relative to PASS423: 4.
- Added source lines: 139; test lines: 158; validator additions: 20; workflow additions: 2.
- PASS424 tests: 8/8 PASS; PASS423 regression tests: 22/22 PASS.
- Actual engineering wall time: NOT RECORDED.
- Estimated engineering time: NOT RECORDED; no duration estimate is inferred from timestamps.
- Progress score remains qualitative readiness to real Jarvis task execution, not completion percentage: 39/100. This pass verifies an invocation contract only and does not advance live execution capability.
- Critical path: trusted event/API expected-context adapter → byte-verified pinned CLI acquisition → trusted artifact retrieval and inner subject hashing → staging attestation to confirm real certificate claims → immutable trusted workflow integration → replay transaction → independent governance review.
- Next bounded pass: implement a trusted expected-context adapter from authenticated event and GitHub run metadata, with adversarial tests. Do not enable signing or execution authority.
