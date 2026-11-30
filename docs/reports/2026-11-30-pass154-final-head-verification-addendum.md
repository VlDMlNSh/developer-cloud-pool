# Pass 154 — final-head RFC 8032 and exact-CI reconciliation (2026-11-30)

This addendum supersedes the **current verification counts and tested-head references** in the initial Pass 154 report/checkpoint. The earlier six-test report remains historical for the first implementation snapshot.

## Target and immutable evidence
- Canonical working PR: #188, branch `feat/pass124-readonly-owner-next-controller-2026-11-28`.
- Tested PR head: `746cfcd488409c49164d43cef04123e252eb13c9`.
- Canonical default `Основной`: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Exact merge-result used by both Actions jobs: `ab39414bacff9931b96a529d66ddca7421ac6f77`.
- GitHub commit read-back confirms merge-result parents, in order: default `34e8c055...`, PR head `746cfcd...`.
- PR API still reports old base SHA `565404f84b6b86afb4dc2d8fa939341f42df6eca`; do not treat that metadata as current base. The exact run checkout and merge commit prove which base was tested.

## Final implementation blobs
- `scripts/backend-attestation-verifier.mjs`: `91d6d6014792afbc6ee0ec19b94e1444b34fdf21`.
- `scripts/backend-attestation-verifier.test.mjs`: `15299bc7c6fd2f5ff58cfe39b5bc09feb7fe9bcf`.
- `scripts/trusted-backend-attestor-keyring.mjs`: `e077d186bd1bd35d12ed6254b8ce63dd70ef660b`.
- `.github/workflows/pool-contract-validation.yml`: `8b55243f1030cdb3cc1fd2baed723dd2faeea226`.
- Reuse First: Node.js built-in `node:crypto` only. No third-party crypto/runtime dependency.

## Final-head test hardening
- Added `verifyEd25519SignatureBytes` to validate canonical unpadded base64url signatures (exactly 64 bytes) and Ed25519 SPKI public keys.
- Added RFC 8032 section 7.1 Ed25519 TEST 1 as a published cryptographic known-answer vector. The test verifies the published signature over the empty message and rejects a one-byte changed message.
- Retained generated ephemeral Ed25519 keypairs for end-to-end backend-attestation tests; private test keys exist only in process memory.
- The final Ed25519 verifier suite is **7/7 PASS**, including the RFC 8032 vector; no committed private key or production key material.

## Exact-head Actions verification
- Pool Contract Validation run [46483039226](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46483039226), job `142075232908`: **SUCCESS**.
  - The test groups in the runner log are 3, 5, 42, 7, 5, 10 and 7: **79/79 PASS**, zero failures.
  - The final group includes the 7 Ed25519 tests; log includes `matches RFC 8032 section 7.1 Ed25519 TEST 1`.
  - `POOL_CONTRACT_VALIDATION=PASS`; workflow YAML and advisory zizmor step completed.
  - Docker boundary smoke: `CONTAINER_BOUNDARY_PROBE=PASS` and `DOCKER_SANDBOX_SMOKE=PASS`.
- Isolated D1 Ledger Proof run [46483037431](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46483037431), job `142075169184`: **SUCCESS**, Node 24.9.0, 9/9 test files, 140/140 Workers-runtime tests.
- Both jobs checked out the exact merge-result `ab39414bacff9931b96a529d66ddca7421ac6f77`, not just a branch label.
- Total observed test cases across the two workflows: **219 passed** (79 Pool Contract groups + 140 D1 tests). These are GitHub-hosted CI/local Workers-runtime proofs, not hosted D1 or production qualification.

## Trust and governance boundary
- `TRUSTED_BACKEND_ATTESTOR_KEYS` remains intentionally empty. The default controller verifier therefore denies every attestation until an owner-approved key is verified out of band and added by reviewed change.
- Key rotation/revocation fields and verifier checks exist, but no independently authenticated root/key ceremony or production key has been supplied.
- No trusted owner-controller callsite or D1 lease/fencing integration invokes this verifier yet. No dispatch or execution authority is granted.
- PR #188 remains OPEN / DRAFT / UNMERGED, current tested head `746cfcd...`, mergeable/clean at read-back, 165 files / 409 commits, zero formal reviews and zero inline review comments. Active ruleset #26550182 requires zero approvals and review-thread resolution; this is a governance gap, not a reason to bypass review.
- Temporary validation PRs #192 and #193 were closed unmerged. Temporary conflicting PR #194 was also closed unmerged as SUPERSEDED; no implementation branch was merged from those temporary PRs.
- Zizmor High `dangerous-triggers` and Low `adhoc-packages` findings remain unresolved. Default-branch `.github/workflows/next-event-controller.yml` is NOT FOUND; live owner /next activation remains NOT RUN.
- Real CODE executor NOT QUALIFIED; approved host/runtime and free model route NOT QUALIFIED.

## Metrics and safety
- New dependencies: 0; secrets/private keys read: 0; provider/model calls: 0; dispatches: 0; executor launches: 0; hosted D1 writes: 0; deployments: 0; merges of PR #188: 0; production mutations: 0; paid resources: 0.
- Active engineering time: NOT MEASURED. Historical cumulative time: NOT MEASURED / NOT RECOVERABLE.
- Status: Ed25519 verifier primitive and exact-head CI VERIFIED; production trust root EMPTY; controller/D1 callsite NOT IMPLEMENTED / NOT VERIFIED; executor NOT QUALIFIED.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.

## Next bounded step
1. Define an owner-controlled, out-of-band trust ceremony for the backend attestor issuer and public key; do not invent, infer or accept keys from agent/task/attestation data.
2. Add the approved key to the controller-owned keyring with validity and revocation metadata through ordinary reviewed governance.
3. Bind the verifier to the trusted controller and existing D1 admission/lease/fencing path; negative-first tests must prove wrong, revoked, expired, replayed or mismatched attestations cannot acquire execution authority.
4. Resolve Zizmor High `dangerous-triggers`, add required independent approval to ruleset #26550182, and qualify an approved executor host before controller activation or untrusted code execution.
5. Keep `dispatch=false` and `executionAuthorized=false` until all Contour A gates are independently accepted.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
