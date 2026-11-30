# Pass 153 continuation checkpoint — trusted backend attestation gate and governance recovery (2026-11-30)

## Target and scope
- Cloud Pool working branch: `feat/pass124-readonly-owner-next-controller-2026-11-28`.
- Target PR head at verification: `6a3d0fd75939f6884d7c1f1b14e30abbeaba1663`.
- Default branch `Основной` at verification: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Bounded scope: harden executor backend attestation interface, run policy tests locally and in exact-head CI, resolve the accidental default-branch test-file commit through the required PR, and refresh project context. No provider dispatch, executor launch, secret access, hosted D1 writes, production mutation or paid resource.

## Changes and security properties
- Updated `scripts/executor-backend-policy.mjs` (blob `41d854c4023d68e423d57deb96a1a41e76efc785`):
  - Removed the unsafe `signatureVerified: true` trust marker.
  - Requires explicit `keyId` and a structurally valid Ed25519-sized base64url signature field.
  - Requires an injected `verifyAttestation(record)` callback. Missing verifier => `BACKEND_SIGNATURE_VERIFIER_UNAVAILABLE`; false or thrown verifier => `BACKEND_SIGNATURE_VERIFICATION_FAILED`.
  - Keeps shared-kernel container isolation rejected; requires `microvm` or `dedicated-host`.
  - Preserves fail-closed checks for fixed CODE profile, task SHA, backend/host identity, freshness, immutable runtime digest, all mandatory capabilities, evidence digests and non-dispatching output.
- Updated `scripts/executor-backend-policy.test.mjs` (blob `7021069b0f4d147f0f620f761768a3b74b68ec92`) to 10 test groups, including missing/false/throwing verifier and prototype/inherited-field rejection. Corrected inherited record expectation to `BACKEND_ATTESTATION_UNTRUSTED`.
- Important limitation: this is a verifier interface contract, NOT a cryptographic verifier implementation. Tests use a deterministic stub. Trusted public-key registry, canonical signed payload, Ed25519/WebCrypto verification, revocation/rotation and trusted controller callsite remain NOT IMPLEMENTED / NOT VERIFIED. A caller-controlled callback must never be accepted as trusted.

## Local verification
- Replayed the exact policy/test source into an isolated temporary directory and ran Node built-in test runner.
- Result: 10/10 test groups PASS, 0 FAIL.
- Temporary source was used because the container could not resolve github.com for clone; the source was copied from the GitHub blobs observed above. CI on exact PR head is the authoritative repository evidence.

## Exact-head CI evidence
- PR #188 HEAD: `6a3d0fd75939f6884d7c1f1b14e30abbeaba1663`.
- Exact merge-result: `068c5bd34f483db606eec95310ff3934c941c5ed`, merging PR head into current default HEAD `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Pool Contract Validation run `46480907125`, job `142067679984`: SUCCESS.
  - Executor backend policy: 10/10 PASS.
  - Existing pool contract suite: 42/42 PASS.
  - Docker runtime smoke: `CONTAINER_CONFIG=PASS`, `CONTAINER_BOUNDARY_PROBE=PASS`, `DOCKER_SANDBOX_SMOKE=PASS`.
  - Docker evidence: UID 65532, loopback-only network, default route absent, egress denied, read-only rootfs, tmpfs, memory 256 MiB, PIDs 64, CPU <= 1.
  - Worker import graph PASS.
- Isolated D1 Ledger Proof run `46480907136`, job `142067628521`: SUCCESS; 9/9 files, 140/140 tests.
- Both runs checked out exact merge-result `068c5bd34f483db606eec95310ff3934c941c5ed`, not merely a green branch status.

## Governance recovery
- Corrective PR #191 was marked ready after checking its single-file deletion diff, exact-head run, merge-result run, current ruleset, 0 required approvals, 0 review threads and mergeability.
- PR #191 merged normally with squash. Merge commit: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Default branch no longer contains the accidentally committed `scripts/executor-backend-policy.test.mjs`; the intended copy remains in PR #188.
- No bypass or direct default-branch write was used for the correction.
- PR #188 remains OPEN / DRAFT / UNMERGED; latest head `6a3d0fd75939f6884d7c1f1b14e30abbeaba1663`; GitHub reports mergeable=true. PR metadata still reports base SHA `565404f84b6b86afb4dc2d8fa939341f42df6eca`, while the verified merge-result used current default SHA `34e8c055d20874966382a9de1b0c4ed341a667d2`. Preserve this discrepancy in the next audit; do not merge the 156-file PR from this pass.
- PR #188 reviews: 0; review threads: 0. Ruleset #26550182 active; required approvals 0; review-thread resolution required; merge methods merge/squash/rebase; no bypass actors.

## Security and runtime blockers
- Zizmor v1.33.1 advisory audit on exact-head CI: 7 findings (5 suppressed), including 1 High `dangerous-triggers` on `.github/workflows/next-event-controller.yml` and 1 Low finding. Findings are advisory but unresolved; the High must be addressed before enabling live controller events.
- Default branch `.github/workflows/next-event-controller.yml`: NOT FOUND. Gemini batch controller: NOT FOUND. Live owner /next controller activation and Gemini dispatch: NOT RUN.
- SentinelX Free inventory: 0 connected hosts; one offline Mac mini; mh-dev-01 and mh-dev-02 disabled; one active slot available. Server 3 identity/capabilities/allowlist NOT VERIFIED. No host was contacted or executed.
- Shared-kernel Docker smoke remains a constrained boundary test, not a qualified untrusted-code execution environment. Real CODE executor NOT QUALIFIED.
- Free model route NOT QUALIFIED; Gemini roles NOT RUN; D1 hosted writes NOT RUN; D1 proof is local CI only.

## Metrics
- Active engineering time: NOT MEASURED. Historical cumulative actual time: NOT MEASURED / NOT RECOVERABLE.
- New dependencies: 0. Secrets read: 0. Provider/model calls: 0. Dispatches: 0. Executor launches: 0. Hosted D1 writes: 0. Deployments: 0. Production mutations: 0. Paid resources: 0.
- Local policy tests: 10/10 PASS.
- Exact-head Pool Contract: SUCCESS; policy 10/10, contract 42/42, Docker smoke PASS.
- Exact-head D1: SUCCESS; 9/9 files, 140/140 tests.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.

## Next continuation
1. Reconcile PR #188 base metadata with the current default branch and re-check its exact merge-result before any merge decision.
2. Implement a real trusted backend attestor: pinned public-key registry, canonical payload digest/signature verification, key rotation/revocation and explicit trust-source binding. Unit tests must use known cryptographic test vectors, not only a stub callback.
3. Bind admission to the existing D1 lease/authentication path without granting dispatch; add integration tests proving untrusted records cannot acquire execution authority.
4. Resolve the Zizmor High finding and the remaining Low finding; do not activate owner /next or Gemini controller while the High remains.
5. Qualify a real approved CODE host and free model route before any dispatch.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
