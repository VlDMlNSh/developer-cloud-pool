# Pass 162 — unified controller/verifier trusted-time contract

Date: 2026-12-01
Repository: https://github.com/VlDMlNSh/developer-cloud-pool

## Target and scope
- Target base: PR #188 feature head `78d9c64ef515e5e36520578028014414daa54fb4`.
- Integration branch: `integration/pass155-161-verifier-controller-2026-12-01`; tested code/test head: `c129f9257ded1d0bf06d0de0153c95ac2265e55e`.
- Integration PR: [#218](https://github.com/VlDMlNSh/developer-cloud-pool/pull/218), OPEN / DRAFT; stacked on PR #188.
- Reconciled PR #208 Pass 155 read-only controller composer with PR #217 Pass 158/159/161 D1 lease and verifier changes.
- This remains a stacked proof branch, not current-default integration or production deployment.

## Findings and correction
Pass 161 corrected the Ed25519 verifier factory to consume trusted time at invocation. The policy evaluator still invoked its callback with only the attestation record, while the Pass 155 controller composer constructed the trusted verifier with an eager timestamp. Combined unchanged, the controller path would supply no time to the new verifier callback and fail key lifecycle verification.

The integrated callback contract is now:
1. `evaluateExecutorBackendAdmission` invokes `verifyAttestation(record, trustedNow)`.
2. Controller admission constructs `createTrustedBackendAttestationVerifier()` without capturing time; the policy supplies the validated per-evaluation timestamp.
3. D1 lease admission keeps its explicit closure `(record) => authority.verifyBackendAttestation(record, trustedNowMs)`, preserving its one-sample contract.

## Changes
- Imported the Pass 155 read-only controller admission composer and test wiring.
- Imported Pass 158/159 D1 lease attestation gate, lease tests and trusted-clock verifier contract.
- Updated `scripts/executor-backend-policy.mjs` to pass its validated trusted timestamp to the verifier callback.
- Updated `scripts/controller-backend-admission.mjs` to call the trusted verifier factory without capturing a time value.
- Extended synthetic Ed25519 coverage through the actual policy callback: accepted at `notBefore`; denied immediately before `notBefore`; denied at `notAfter`. The admitted result asserts `dispatch=false` and `executionAuthorized=false`.
- Kept the production trust keyring empty and the controller composer read-only/deny-only.
- Reused existing native Node `node:crypto` Ed25519, canonical signing/digest code, policy, controller composer and D1 ledger. New dependencies: 0.

## Exact-head CI evidence
Both pull-request workflows completed successfully for PR head `c129f9257ded1d0bf06d0de0153c95ac2265e55e`. GitHub Actions checked out the synthetic PR merge result `987fa08ea2cda8d52e93c6be0e2c55bb0d170403` (head merged with base `78d9c64...`); describe this as merge-result CI, not a standalone head checkout.

- Isolated D1 Ledger Proof: [run 46692247606](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46692247606), job `142802510226`: SUCCESS; 9/9 test files, 145/145 tests. `test/lease-fencing.test.ts`: 25/25. Clean Node 24 setup, `npm ci`, inert Worker entrypoint check and fresh D1 migration/test command all completed successfully.
- Pool Contract Validation: [run 46692247484](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46692247484), job `142802511128`: SUCCESS. Relevant suites: executor-backend-policy 10/10; Ed25519 verifier 8/8; controller backend-admission 6/6. Other reported suites: owner/controller contracts 42/42, synthetic executor 7/7, container smoke tests 5/5, sandbox capability probe 3/3.
- Workflow YAML: 7/7 files parsed.
- `POOL_CONTRACT_VALIDATION=PASS`; `WORKER_IMPORT_GRAPH=PASS modules=1 edges=0`.
- Docker sandbox smoke: PASS; logs report UID 65532, loopback-only networking, absent default route, egress denied, read-only rootfs and bounded tmpfs/resources.
- `POOL_DISPATCH_ENABLED` guard accepted disabled/unset; no dispatch was invoked.

### Security scan finding still open
The advisory Zizmor v1.33.1 scan completed but returned 7 findings: 5 suppressed, 1 LOW and 1 HIGH. The HIGH finding is `dangerous-triggers` in the owner `issue_comment` controller workflow. The workflow currently runs Zizmor with `--no-exit-codes`, so CI success does not resolve or waive this security finding. Treat this as an activation/security-qualification blocker pending a documented review and approved remediation or narrowly justified disposition.

## Governance and remaining limits
- PR #218 remains OPEN / DRAFT; formal review submissions: 0.
- Independent security review: NOT RUN.
- Production keyring remains intentionally empty. No key ceremony, trusted source registry binding, production clock adapter, authenticated executor principal mapping or production controller callsite was established by this pass.
- PR #188 remains OPEN / DRAFT / UNMERGED and is based on old default SHA `565404f84b6b86afb4dc2d8fa939341f42df6eca`; the observed current default `Основной` HEAD is `34e8c055d20874966382a9de1b0c4ed341a667d2`. Current-default reconciliation remains required by Issue #140.
- Local tests: NOT RUN separately; CI tests ran on ephemeral GitHub-hosted runners.
- No secrets/private-key values read or provisioned; no provider/model calls, dispatch, executor launch, hosted D1 writes, deployment, merge, production mutation or paid resources.

## Disposition
Pass 162 integration code/test: VERIFIED at PR merge-result CI level. Security scan: one HIGH finding remains open. Independent review and production qualification: NOT RUN / NOT VERIFIED. Contour A remains BLOCKED / NOT QUALIFIED / NOT ACCEPTED. Contour B remains DEFERRED.

## Next
Resolve the `dangerous-triggers` finding through review without weakening owner/repository/issue gating or read-only permissions; obtain independent security review; then reconcile the stacked PR chain onto current default under Issue #140. Do not merge or activate the controller on CI success alone.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md