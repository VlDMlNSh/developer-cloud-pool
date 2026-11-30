# Pass 154 — Ed25519 executor backend attestation verifier (2026-11-30)

## Target and scope
- Contour A only.
- Implementation branch: `feat/pass154-ed25519-backend-attestor-2026-11-30`, based on PR #188 current head `e6e504be94cc118091c4228c78387cd5c63697e8`.
- Canonical default `Основной`: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- This pass implements the missing cryptographic verifier primitive identified by Pass 153. It does not create or provision production trust roots, integrate a production controller callsite, grant execution authority, or enable dispatch.

## Reuse First
- Reused Node.js built-in `node:crypto` (`createPublicKey`, `verify`, `createHash`) for Ed25519 verification and SHA-256; no third-party runtime dependency.
- Reused the existing `REQUIRED_CAPABILITIES` and `REQUIRED_EVIDENCE` constants from `scripts/executor-backend-policy.mjs` rather than introducing a second contract.
- Implemented a fixed-schema canonical JSON subset with deterministic property ordering, primitive validation, own data-property checks, and domain-separated digest/signature bytes. This is a fixed attestation-record profile, not a general-purpose RFC 8785 implementation.
- RFC 8785 describes deterministic JSON canonicalization for cryptographic hashing/signing: https://www.rfc-editor.org/rfc/rfc8785.html
- Node.js documents `crypto.verify(null, data, publicKey, signature)` for Ed25519: https://nodejs.org/download/release/v24.21.0/docs/api/crypto.html

## Implementation
- Added `scripts/executor-backend-attestation.mjs` (blob `74ff281d68828da7f1417530508d8591b334de6c`).
- Added `scripts/executor-backend-attestation.test.mjs` (blob `4ba5634e81a7d8bf43c7f61cfcc13af0146b7c14`).
- Added the new test command to `.github/workflows/pool-contract-validation.yml` (blob `47a9be701c4e44eda9366b4b135a36a6673273f5`).
- The verifier requires exact record and trust-key schemas, an Ed25519 public key, an issuer/key-ID allowlist match, canonical base64url encoding of a 64-byte signature, payload digest equality, and a valid domain-separated Ed25519 signature.
- The verifier returns `false` on malformed records, unknown keys, key/issuer mismatch, signature tampering, digest tampering, invalid canonical forms, and verification errors.
- The module exposes a verifier callback compatible with `evaluateExecutorBackendAdmission`; the existing policy continues to hard-code `dispatch=false` and `executionAuthorized=false`.

## Trust boundary and limitations
- No production trust roots are embedded or provisioned. Empty trusted-key registry denies every attestation.
- The supplied trusted-key list must come from a separately authenticated, owner-approved trust registry. It must never be derived from a task, attestation, GitHub comment, or agent output.
- Trusted-key registry authenticity, root-signature verification, persistence, owner authority, key rotation/revocation, and trusted controller callsite are NOT IMPLEMENTED / NOT VERIFIED.
- The verifier does not itself establish that a supplied public-key list is trusted; that boundary belongs to the not-yet-integrated controller/registry.
- No D1 lease composition was changed. No dispatch, executor, provider/model request, hosted D1 write, secret read, deployment, production mutation, or paid resource use.

## Verification evidence
- Validation-only PR #192 exposed the exact implementation code/test/workflow content for GitHub Actions. PR #192 remains a temporary validation surface and MUST NOT be merged.
- Validation branch head: `8fd1a9dd870c8871009fa789e64870794eb86193`.
- Exact merge-result checked out by both jobs: `77e7ef048155fc66168b00e0fb91331a95d08359` (head `8fd1a9d...` merged with default `34e8c055...`).
- Pool Contract Validation run `46481759440`, job `142070672960`: SUCCESS.
  - New Ed25519 verifier tests: 10/10 PASS.
  - Existing backend policy tests: 10/10 PASS.
  - Overall Node test groups in Pool Contract job: 82/82 PASS, 0 failures.
  - `POOL_CONTRACT_VALIDATION=PASS`, workflow YAML parsing and advisory zizmor step completed successfully.
  - Existing constrained Docker smoke: `CONTAINER_BOUNDARY_PROBE=PASS`, `DOCKER_SANDBOX_SMOKE=PASS`.
- Isolated D1 Ledger Proof run `46481758869`, job `142070671905`: SUCCESS; Node 24.9.0, 9/9 test files, 140/140 Workers-runtime tests.
- Combined observed CI tests: 222 passed across the two workflows. These are local/CI proofs only, not hosted-D1 or production qualification.
- Local clone/test replay was NOT RUN: the execution container could not resolve `github.com`. GitHub Actions supplied the verified test execution.

## Governance and current project state
- PR #191 was merged normally; default HEAD is `34e8c055d20874966382a9de1b0c4ed341a667d2` and the unintended default-branch test file was removed.
- PR #188 remains OPEN / DRAFT / UNMERGED; current head `e6e504be94cc118091c4228c78387cd5c63697e8`, base metadata `565404f84b6b86afb4dc2d8fa939341f42df6eca`, mergeable=true, 394 commits / 158 files, formal reviews 0. Its base metadata is older than the current default HEAD; do not merge or rewrite automatically.
- Active ruleset #26550182 still requires a PR and review-thread resolution but has `required_approving_review_count=0` and no CODEOWNERS approval. This remains a governance gap.
- Default-branch `.github/workflows/next-event-controller.yml` remains NOT FOUND; live owner `/next` activation NOT RUN.
- Pass 153's unresolved Zizmor High `dangerous-triggers` finding still blocks activation of the owner `/next` event controller.

## Metrics and status
- New dependencies: 0. Secrets read: 0. Provider/model calls: 0. Dispatches: 0. Executor launches: 0. Hosted D1 writes: 0. Deployments: 0. Production mutations: 0. Paid resources: 0.
- Active engineering time: NOT MEASURED. Historical cumulative time: NOT MEASURED / NOT RECOVERABLE.
- Ed25519 verifier primitive: IMPLEMENTED / CI VERIFIED.
- Production trust root and key registry: NOT IMPLEMENTED / NOT VERIFIED.
- Trusted controller callsite and D1 lease binding: NOT IMPLEMENTED / NOT VERIFIED.
- Real CODE executor: NOT QUALIFIED. Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.

## Next bounded step
1. Define an owner-controlled, root-authenticated backend public-key registry with issuer/key-ID binding, key lifecycle, rotation and revocation.
2. Bind that registry to the verifier from a trusted controller-only callsite; agent/task input must never control trusted keys.
3. Compose cryptographic verification with the existing D1 admission/lease/fencing chain from Issue #140 and prove that invalid, stale, revoked, replayed or mismatched attestations cannot acquire execution authority.
4. Preserve `dispatch=false` and `executionAuthorized=false` until independent security review, an approved executor host, and all Contour A gates pass.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md