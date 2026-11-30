# Pass 154 — Ed25519 backend attestation verifier (2026-11-30)

## Target and scope
- Repository: VlDMlNSh/developer-cloud-pool.
- PR #188 working branch: feat/pass124-readonly-owner-next-controller-2026-11-28.
- Starting PR head: e6e504be94cc118091c4228c78387cd5c63697e8.
- Final source/workflow head: 7be1747159203cd06ee40081fa560f8382837b08.
- Current default HEAD observed: 34e8c055d20874966382a9de1b0c4ed341a667d2. PR API base SHA still reports 565404f84b6b86afb4dc2d8fa939341f42df6eca; the exact CI merge-result logs explicitly identify 34e8c055... as the default parent.
- Bounded scope: implement a pure Ed25519 verifier, empty controller-owned trust root, adversarial tests and CI integration. No controller dispatch, scheduler integration, real host operation, provider route, hosted D1 write or production action.

## Reuse First
- Reused Node.js built-in node:crypto Ed25519 primitives (createPublicKey, verify, generateKeyPairSync/sign in tests), existing policy evaluator, node:test and Pool Contract Validation workflow.
- No new packages, third-party crypto dependencies, services or paid resources.

## Implementation
- Added scripts/backend-attestation-verifier.mjs (GitHub blob 8624eca9f4a358e9517e03e5c4c7b93e3b432f97).
- Added scripts/trusted-backend-attestor-keyring.mjs (blob e077d186bd1bd35d12ed6254b8ce63dd70ef660b). The production keyring is intentionally empty. It must remain empty until an owner-approved public key and issuer are verified out of band and added through reviewed governance.
- Added scripts/backend-attestation-verifier.test.mjs (blob 394cf1798103e1ffd9809698c05c878ef95cb4fb). Tests generate ephemeral Ed25519 keypairs in memory; no private key or fixed test private key is committed.
- Canonical signed bytes are a fixed ordered tuple domain-separated by cloud-pool.executor-backend-attestation/v1. The tuple includes schema/issuer/key ID/backend/host/profile/qualification/isolation/runtime digest/time bounds and exact ordered capability/evidence entries. SHA-256 digest is checked against attestationDigest; Ed25519 signature verifies over the exact UTF-8 tuple bytes.
- Verifier requires an exact record schema, exact own capability/evidence maps, a trusted key ID, issuer match, Ed25519 SPKI PEM, key validity interval and revocation time. Bad format, unknown key, malformed registry, unsupported key algorithm, wrong key, modified payload/digest/signature, expired/not-yet-valid/revoked key, or inherited/extra fields all fail closed.
- createTrustedBackendAttestationVerifier closes over the controller-owned static keyring, not a caller-provided key map. Because the shipped registry is empty, that production callback rejects every attestation until an approved public key is added.
- Pool Contract workflow now runs scripts/backend-attestation-verifier.test.mjs after executor-backend-policy.test.mjs.
- The verifier is a pure module and is NOT yet wired into a trusted owner /next controller or durable D1 backend registry. No production signature issuer, approved key, key rotation/revocation delivery path, or trusted callsite is available. No execution authority is granted by this pass.

## Local verification
- Node.js v22.16.0, node --test backend-attestation-verifier.test.mjs: 6/6 passed, 0 failures/skips.
- Test cases cover valid Ed25519 signature, payload/digest/signature tampering, unknown key/issuer/wrong key, key validity and revocation, malformed registry/algorithm/key and default empty production trust root.
- Ephemeral test signing keys are generated per test process and kept in memory only. No secret files, environment secrets, provider credentials or key material were read.

## Exact merge-result CI
- PR #188 head: 7be1747159203cd06ee40081fa560f8382837b08.
- Exact merge-result: 547b71b (full commit in runner log: merge of PR head 7be1747159203cd06ee40081fa560f8382837b08 into default 34e8c055d20874966382a9de1b0c4ed341a667d2).
- Pool Contract Validation run 46482451634 / job 142073106104: SUCCESS. Log confirms checkout of merge-result 547b71b; backend Ed25519 verifier suite 6/6, backend admission suite remains in workflow, POOL_CONTRACT_VALIDATION=PASS, existing contract 42/42, Docker boundary and DOCKER_SANDBOX_SMOKE=PASS.
- Isolated D1 Ledger Proof run 46482451693 / job 142073102979: SUCCESS on the same merge-result 547b71b; 9/9 files, 140/140 tests. This is local Workers-runtime proof, not hosted D1 qualification.
- Zizmor v1.33.1 remains advisory (`--no-exit-codes`): 7 findings total (5 suppressed), including one High dangerous-triggers and one Low adhoc-packages. Green CI does not clear them; High remains a blocker for live controller activation.

## Governance, host and activation status
- PR #188 remains OPEN / DRAFT / UNMERGED; head 7be1747159203cd06ee40081fa560f8382837b08; mergeable=true; 161 changed files; 0 submitted reviews and 0 inline review threads. Do not merge this large PR from this pass.
- PR #191 corrective change remains merged normally at 34e8c055d20874966382a9de1b0c4ed341a667d2. The unintended default-branch test addition is removed.
- PR API base.sha still reports 565404f..., but CI merge-result logs show actual default parent 34e8c055...; retain this metadata discrepancy for next governance audit.
- SentinelX inventory remains 0 connected hosts; one Mac mini offline, two hosts user-disabled. Host 3 identity/capabilities/allowlist NOT VERIFIED. No host contacted or commands executed.
- Default branch .github/workflows/next-event-controller.yml remains NOT FOUND; live owner /next controller activation NOT RUN; Gemini dispatch NOT RUN.
- Real CODE executor NOT QUALIFIED; free model route NOT QUALIFIED; key registry production trust root EMPTY.

## Metrics and safety
- New dependencies: 0. Paid resources: 0.
- Secret/private-key reads: 0. Provider/model calls: 0. Dispatches: 0. Executor launches: 0.
- Hosted D1 writes: 0. Deployments: 0. Merge of PR #188: 0. Production mutations: 0.
- Active and historical cumulative engineering time: NOT MEASURED.
- Status: Ed25519 verifier module IMPLEMENTED; local tests VERIFIED 6/6; exact merge-result Pool Contract VERIFIED; exact merge-result D1 proof VERIFIED 140/140; production trusted keyring NOT CONFIGURED; trusted controller callsite NOT IMPLEMENTED; real executor NOT QUALIFIED.
- Contour A BLOCKED / NOT ACCEPTED. Contour B DEFERRED.

## Next bounded step
1. Resolve PR #188 base/current-default metadata discrepancy under normal governance; do not force-push or merge blindly.
2. Obtain an owner-approved backend attestor identity and public key through an out-of-band trust ceremony; never invent or infer a public key.
3. Review and add the approved public key to the controller-owned keyring with validity/revocation metadata and known cryptographic test vectors.
4. Bind the verifier to the trusted controller/D1 admission path and test key rotation/revocation plus replay/canonical payload invariants. Keep dispatch false.
5. Resolve Zizmor High dangerous-triggers before live owner controller activation; qualify an approved host and runtime before untrusted execution.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md