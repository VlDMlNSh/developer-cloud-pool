# PASS423 — Consumer-side attestation policy adapter

Date: 2026-12-31  
Status: **IMPLEMENTATION SUCCEEDED / EXACT-HEAD CI VERIFIED / CRYPTOGRAPHIC VERIFICATION NOT INTEGRATED**  
Contour: A only  
Dispatch and execution authorization: disabled

## 1. Frozen inputs and target

- Base branch: `security/pass422-consumer-attestation-replay-contract-2026-12-31`.
- Target SHA: `5e4b699194759c73c6650f85edac13e8ccb01d41`.
- Canonical branch `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- PASS421 PR #301: OPEN/DRAFT/UNMERGED; exact head `e9e7a7bb6b00d7af5032a554bcd3ca41b3271a61`; exact-head CI run `53023228192` SUCCESS.
- PASS422 PR #302: OPEN/DRAFT/UNMERGED, stacked on PASS421; reviews 0 at initial PASS423 inspection.
- PASS423 branch: `security/pass423-consumer-attestation-policy-adapter-2026-12-31`.
- Final code/test SHA verified by exact-head push CI: `dbe8edd588d4530e4da2430fc9351e9de4f1ce60`.
- PASS423 exact-head run: `53025376182`; Pool Contract Validation job: `164188468628` SUCCESS.
- PASS423 is a pure policy adapter and test pass. No attestation, cryptographic trust root, signer permissions, D1 mutation, task dispatch, executor execution, merge, or deployment is included.

## 2. Reuse First

### REUSE — GitHub CLI and Sigstore

- Reviewed GitHub CLI release `v2.108.0`, tag commit `2f28d66fec4786d7e0fe6e549407932b73435b81`.
- Linux x86_64 archive: `gh_2.108.0_linux_amd64.tar.gz`.
- Release asset SHA-256 from the GitHub Releases API: `09e70fd99387e52be0194131aafbac111d3404970ccc0a936f77654bba5f691e`.
- Release checksum asset SHA-256: `4fd0bf8b248d6a2c9f8a2701af24241e577d0995c5bba6cdcc2e4cf81ed13cac`.
- PASS423 policy rejects all other CLI versions and archive digests. It deliberately does not install or launch the binary; the actual download, archive hash check, installation, binary version read-back and invocation wrapper remain NOT RUN.

### REUSE — sigstore-go / CLI verification result schema

The official GitHub CLI implementation and its sigstore-go dependency were inspected at the immutable tags:
- `cli/cli@v2.108.0`, tag target commit `2f28d66fec4786d7e0fe6e549407932b73435b81`.
- `sigstore/sigstore-go@v1.4.2`.

The CLI JSON shape has one top-level array entry per verified attestation; each entry contains `attestation` and `verificationResult`. The latter contains the verification-result media type, certificate summary, verified timestamps, and in-toto statement (subject, predicate type and predicate). The CLI documentation explicitly warns that predicate values remain user-controllable, unlike the certificate and verified timestamp material.

### ADAPT

- PASS419 immutable trusted reusable workflow remains the intended producer boundary.
- PASS422 consumer/replay contract remains normative.
- Existing isolated D1 admission proof patterns are noted for a later replay transaction implementation only; no D1 operation was performed.

### BUILD

A small project-specific pure post-cryptographic policy adapter was added. It does not duplicate Sigstore signature, DSSE, Rekor, certificate-chain or timestamp cryptography.

## 3. Implemented files

Added:
- `scripts/attestation-consumer-policy.mjs`
- `scripts/attestation-consumer-policy.test.mjs`

Updated:
- `scripts/validate-pool-contract.mjs` — static regression assertions for the new policy, pinned toolchain, adversarial suite and no-authority properties.
- `.github/workflows/pool-contract-validation.yml` — feature-branch push trigger and execution of the dedicated Node test suite. Permissions remain read-only; signing permissions were not added.

### Policy enforced by the helper

1. Requires an external cryptographic verifier exit code of zero; otherwise denies.
2. Requires exact CLI `2.108.0` and exact Linux x86_64 release-archive SHA-256.
3. Requires exactly one verified result and rejects unknown top-level/result schema fields.
4. Requires exact GitHub OIDC issuer, repository/owner identity, repository ID, reusable workflow identity and immutable signer-workflow digest.
5. Requires GitHub-hosted runner.
6. Requires exact source repository digest and case-sensitive source ref.
7. Binds certificate run invocation URI to the expected workflow run ID and attempt.
8. Requires at least one well-formed verified timestamp.
9. Requires exact in-toto Statement v1 and a project-specific predicate type.
10. Requires exactly one subject named `pass419-evidence.json` with SHA-256 equal to the expected inner JSON digest. ZIP/artifact digest substitutions are rejected.
11. Cross-checks predicate repository, event action, candidate/base/source commits, workflow path/SHA, run ID/attempt, subject and manifest digests, and bounded object counts.
12. Rejects unknown authority-bearing fields and any predicate claim of `provenanceStatus=VERIFIED`, `dispatch=true`, or `executionAuthorized=true`.

Successful policy output is explicitly `authority=NONE`, `provenanceStatus=NOT_VERIFIED`, `dispatch=false`, `executionAuthorized=false`.

### Expected context remains a trusted-input boundary

The adapter does not independently authenticate its `expected` object. The caller must derive its repository identity, event action, PR head/base, source repository digest/ref, signer workflow SHA, run ID/attempt, evidence file SHA-256 and manifest SHA-256 from authenticated GitHub event/API context, the exact file bytes and governance-controlled policy—not from the certificate or predicate itself.

For PR events, the candidate/target commit identity and the source-repository digest are intentionally separate expected values. Their exact mapping to the GitHub OIDC certificate for this reusable-workflow invocation remains NOT VERIFIED pending a non-authoritative staging attestation.

## 4. Exact-head test and CI evidence

- Run [53025376182](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53025376182) — COMPLETED / SUCCESS at exact HEAD `dbe8edd588d4530e4da2430fc9351e9de4f1ce60`.
- Pool Contract Validation job [164188468628](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53025376182/job/164188468628) — SUCCESS.
- Workflow YAML parse: all 8 repository workflow YAML files on the candidate workspace parsed successfully.
- Pool contract validator: `POOL_CONTRACT_VALIDATION=PASS`.
- New consumer-policy suite: 22 passed / 0 failed / 0 skipped.
- `trusted-runner-proof` job was SKIPPED because this CI run was a feature-branch push, not a same-repository PR event.
- Browser smoke job was SKIPPED by design.
- No npm root project check was run; this repository path does not expose a root `package.json` for `npm run check`.

Two earlier PASS423 CI runs exposed test expectation defects and were corrected:
- Run `53025076299`: failed 2 / 22; the malformed-input test wrapper supplied the wrong shape, and the missing-certificate test expected a later-layer schema error instead of the earlier signature schema failure.
- Run `53025153366`: same two test expectation failures, before the correction.
- Final run `53025220001` at `3ab0080f22372bffd55f4ef454cd3be8b9c38497`: SUCCESS, 22/22.
- Final run `53025376182` at `dbe8edd588d4530e4da2430fc9351e9de4f1ce60`: SUCCESS after adding validator checks for test execution and the no-signing boundary.

## 5. Residual qualification gaps

- No actual `gh attestation verify` process was run.
- GitHub CLI release archive was not downloaded, hash-computed in the workflow, installed or executed. The official release asset digest is pinned; actual binary provenance and process invocation remain NOT VERIFIED.
- No staging attestation was created, so the exact real-world certificate extension values (notably signer SAN/buildSignerURI, runInvocationURI, source repository digest/ref and attempt mapping) remain NOT VERIFIED against this PASS419 workflow.
- No consumer-side trusted GitHub API adapter supplies `expected` values yet.
- No evidence JSON was hashed from an actual artifact, and no real inner subject digest was verified.
- No signed attestation was generated and no OIDC/attestation permissions were enabled.
- No atomic replay ledger or D1 integration is implemented.
- PASS423 success is a pure policy-helper and synthetic-fixture test result. It is not proof of signed provenance, anti-replay, execution authorization or task execution.

## 6. Governance and execution status

- Ruleset #26550182 remains ACTIVE; required approving reviews = 0; required status checks absent in returned rules; bypass actors none.
- PASS421 PR #301 and PASS422 PR #302 remain separate Draft, unmerged stacks; independent reviews 0 at start of PASS423. Refresh current values before future action.
- Gemini controller absent from canonical workflow directory; Gemini dispatch NOT RUN.
- SentinelX had zero connected hosts at initial read; Claude Code NOT RUN.
- Cloudflare writes/deploy remain BLOCKED by account identity mismatch.
- No secrets read, no permissions escalation, no D1 write, no production mutation, no provider/model call, no task dispatch, no merge or deployment.

## 7. Metrics

- Consumer policy tests: 22 PASS / 0 FAIL / 0 skipped.
- Pool Contract Validation: 1 exact-head run SUCCESS.
- Workflow YAML files parsed: 8.
- Earlier failed CI attempts: 2; both caused by test assertion/fixture issues and corrected before final green.
- Browser smoke: SKIPPED.
- Trusted reusable proof on PASS423 exact-head push: SKIPPED by event condition.
- Actual engineering wall time: NOT RECORDED.
- Estimated effort: NOT RECORDED.
- Executors dispatched: 0.
- Signing permissions granted: 0.

## 8. Next bounded pass

PASS424 — implement the trusted runner-side verifier invocation contract (without granting signing permissions): verify/download the pinned gh archive by digest, run its exact `gh --version` binary, invoke `gh attestation verify` with exact repo/signer/source/predicate/issuer selectors, capture JSON safely, independently hash the inner evidence file, and feed the result into this adapter. Before any real attestation or OIDC/signing permission is enabled, perform the certificate extension mapping with a non-authoritative staging fixture under explicit governance. Add exact integration tests for expected event/API data and the invocation wrapper. No dispatch or execution authority.
