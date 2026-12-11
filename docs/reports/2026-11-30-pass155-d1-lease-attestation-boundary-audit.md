# Pass 155 — trusted backend attestation to D1 lease boundary audit (2026-11-30)

## Target and scope
- Repository: `VlDMlNSh/developer-cloud-pool`.
- Target PR #188 head: `2d82028b7600bbeb88f96b36461e5584f7172dd5`.
- Default branch `Основной`: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Exact merge-result tested by both CI workflows: `dd9df3f079303983a7279ed91bbdbd3da9cc49c7`.
- Bounded pass: read-only source/security audit of Ed25519 attestor, backend policy, D1 admission and lease boundary; no runtime code or schema change.

## Reuse First
- Retain Node.js built-in `node:crypto` Ed25519 implementation; no third-party crypto dependency is needed.
- Reuse existing controller-owned keyring and verifier; do not create a parallel verifier or accept a key registry from task/agent/API data.
- Reuse the existing authenticated principal and D1 lease/fencing adapter; bind the attestation at that boundary rather than creating a new dispatch service.

## Verified source read-back
- `scripts/backend-attestation-verifier.mjs`, blob `91d6d6014792afbc6ee0ec19b94e1444b34fdf21`: verifies canonical signed tuple, SHA-256 digest, Ed25519 signature, issuer/key ID, key validity window and revocation.
- `scripts/trusted-backend-attestor-keyring.mjs`, blob `e077d186bd1bd35d12ed6254b8ce63dd70ef660b`: intentionally empty frozen trust root.
- `scripts/executor-backend-policy.mjs`, blob `41d854c4023d68e423d57deb96a1a41e76efc785`: pure admission policy requires an injected verifier and returns `dispatch=false`, `executionAuthorized=false`; its comment explicitly assigns provenance verification to the caller.
- `proofs/d1-ledger/src/acquire-attempt-lease.mjs`, blob `0b4798a8a0a38484682165ef8c5265807a04e27b`: `acquireAttemptLease(db,input,authenticateExecutor,trustedClock)` authenticates executor principal and trusted time, then updates the task lease and verifies primary readback. It has no backend-attestation argument, no verifier callback, no backend ID binding and no call to the Ed25519 verifier.
- `proofs/d1-ledger/test/lease-fencing.test.ts`, blob `e5d51bdac5171ceaafdda452e2e90a323c3be024`: adapter success test obtains `LEASE_ACQUIRED` using authenticated principal + trusted clock only; no attestation is supplied or verified. The test suite therefore verifies lease fencing, not attestation-gated lease admission.
- `proofs/d1-ledger/src/admit-qualified-task.mjs`, blob `f4c788c1d5231cdce3a84d006b07407971ef6491`: admission validates route/issuer/account/quota evidence and writes admission/attempt receipts, but no executor backend attestation is verified there.
- `.github/workflows/next-event-controller.yml`, blob `e8c673349a1ad1ebbc5616fd9541dc38986f4969`: read-only workflow-pinned controller exists on the feature branch. The same path is NOT FOUND on default branch; do not claim live activation.

## Finding F-155-01 — backend attestation is not a D1 lease precondition
Severity: HIGH / launch-blocking.

The Ed25519 primitive and pure admission policy are independently tested, but the D1 lease path does not consume either. An executor principal can pass the current adapter's authentication checks and acquire a lease without a backend attestation record or signature-verification callback. This is a composition gap, not a cryptographic primitive defect.

Impact:
- The signed backend identity, host ID, profile, runtime digest, isolation class, capability set, evidence digests and attestation validity/revocation window are not bound to the executor principal at lease time.
- A successful lease test is not evidence that only a qualified/attested backend can lease a task.
- The intentionally empty production keyring currently denies through the standalone verifier, but that fail-closed property is bypassed by the lease adapter because it never invokes the verifier.

## Required remediation contract (not implemented in this pass)
1. Make the lease boundary require a controller-fetched attestation and a verifier callback injected only from controller-owned code; absence of either must return DENY before any D1 write.
2. Bind the verified record to the authenticated principal: `backendId`, `hostId`, `profileId`, `executorId`/subject and task profile must match a trusted mapping; do not compare against caller-controlled values alone.
3. Sample trusted time once after principal authentication and immediately before admission; pass that same trusted instant to key validity, revocation, attestation age/expiry and lease TTL checks.
4. Verify exact canonical payload digest/signature using the existing verifier and controller-owned immutable keyring; never accept an injected registry or public key from the request.
5. Preserve D1 atomicity/fencing: verifier failure must cause zero writes; after a successful verifier result, lease acquisition must still use primary readback, generation fencing and existing rollback/recovery rules.
6. Add real Ed25519-signed fixture keys generated per test (never production keys), and adversarial D1 tests for absent record, invalid signature/digest, unknown issuer/key, wrong backend/host/profile, expired/not-yet-valid/revoked key, stale/future attestation, verifier throw, trusted-clock rollback, and ambiguous write recovery.
7. Keep `dispatch=false` and `executionAuthorized=false`; this pass must not enable execution. Production keyring remains empty until separate owner-approved out-of-band key ceremony.

## Exact-head CI evidence
- Pool Contract run [46497763619](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46497763619), job `142127160232`: SUCCESS; checks out merge-result `dd9df3f079303983a7279ed91bbdbd3da9cc49c7`; dispatch variable observed `POOL_DISPATCH_ENABLED=false`; contract suite 42/42; backend policy 10/10; Ed25519 verifier 7/7 including RFC 8032 §7.1 TEST 1; Docker boundary/smoke PASS.
- D1 run [46497763568](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46497763568), job `142127157678`: SUCCESS on the same merge-result; 9/9 files, 140/140 tests.
- Zizmor v1.33.1 advisory audit still reports High `dangerous-triggers` and Low `adhoc-packages`; the workflow uses `--no-exit-codes`, so green CI does not remediate these findings. High remains a live-controller blocker.
- PR #188 remains OPEN/DRAFT/UNMERGED; formal reviews 0 and inline threads 0. Its base metadata remains stale at `565404f...`; exact CI merged current default `34e8c055...` with PR head `2d82028...`. Do not merge automatically.

## Safety and metrics
- New dependencies: 0; secrets/private keys read: 0; provider calls: 0; dispatches: 0; executor launches: 0; hosted D1 writes: 0; deployments: 0; production mutations: 0; paid resources: 0.
- Actual active engineering time: NOT MEASURED. No duration estimate inferred from session wall-clock.
- No code changes or tests authored in Pass 155; CI evidence above validates existing branch state only.
- Pass disposition: source audit VERIFIED; F-155-01 HIGH/BLOCKED; Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.

## Next bounded step
Implement the attestation gate at the D1 lease adapter using the existing verifier and empty controller-owned keyring, with fail-closed behavior and adversarial D1 tests. Do not add a production key, enable dispatch, activate the default controller, or launch a worker. Resolve Zizmor High in a separate reviewed workflow-security change before activation.

Canonical MediaHub map (separate project): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
