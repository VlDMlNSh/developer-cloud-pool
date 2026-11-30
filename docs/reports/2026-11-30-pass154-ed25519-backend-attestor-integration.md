# Pass 154 — Ed25519 backend attestor integration and exact-head reconciliation (2026-11-30)

## Target and scope
- Repository: `VlDMlNSh/developer-cloud-pool`.
- Working branch / PR: `feat/pass124-readonly-owner-next-controller-2026-11-28` / [PR #188](https://github.com/VlDMlNSh/developer-cloud-pool/pull/188).
- Verified code/workflow head: `7be1747159203cd06ee40081fa560f8382837b08`.
- Current default `Основной`: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Exact merge-result used by both CI jobs: `547b71bffe837401156c63761f9b12b3b61449b7` (merge of PR head `7be1747...` into default `34e8c05...`).
- Bounded scope: reconcile the cryptographic backend attestor, verify current merge-result CI and governance, close stale duplicate validation surfaces, and refresh durable context. No dispatch, executor launch, provider calls, hosted D1 writes, secrets, deployment or production mutation.

## Implementation read-back
- `scripts/backend-attestation-verifier.mjs` blob `8624eca9f4a358e9517e03e5c4c7b93e3b432f97`:
  - Node built-in `node:crypto` Ed25519 signature verification.
  - Fixed-position canonical signing tuple and SHA-256 digest.
  - Exact record/key field allowlists, issuer/key ID binding, Ed25519 algorithm check.
  - Public-key validity window (`notBefore` / `notAfter`) and revocation timestamp checks.
  - `createTrustedBackendAttestationVerifier` uses the controller-owned keyring.
- `scripts/trusted-backend-attestor-keyring.mjs` blob `e077d186bd1bd35d12ed6254b8ce63dd70ef660b`: intentionally empty immutable trust root. This is fail-closed; no production key is configured.
- `scripts/backend-attestation-verifier.test.mjs` blob `394cf1798103e1ffd9809698c05c878ef95cb4fb`: six test groups use ephemeral Ed25519 test keys and cover valid signature, payload/digest/signature tampering, unknown issuer/key, wrong key, key expiry/revocation, malformed registry and empty production trust roots.
- Existing `scripts/executor-backend-policy.mjs` requires an injected verifier and keeps `dispatch=false` / `executionAuthorized=false`.
- Source diff shows verifier use in its tests and exported adapter, but no production/controller callsite binding it to the D1 lease/admission path. That integration remains NOT VERIFIED / NOT IMPLEMENTED. A passing pure policy test is not production admission.

## Exact merge-result CI
- Pool Contract Validation run [46482451634](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46482451634), job `142073106104`: SUCCESS.
  - Job log checks out `547b71bffe837401156c63761f9b12b3b61449b7`, explicitly merging PR #188 head `7be1747159203cd06ee40081fa560f8382837b08` into default `34e8c055d20874966382a9de1b0c4ed341a667d2`.
  - `POOL_DISPATCH_ENABLED: false` observed in the validation job environment.
  - Pool Contract validator PASS; 78 tests across the configured suites, 0 failures.
  - Backend admission policy tests: 10/10 PASS.
  - Ed25519 verifier tests: 6/6 PASS.
  - Docker constrained boundary smoke: `CONTAINER_BOUNDARY_PROBE=PASS`, `DOCKER_SANDBOX_SMOKE=PASS`. This is a synthetic smoke test, not qualification of an untrusted-code runtime.
  - Zizmor v1.33.1 advisory audit executed. Existing High `dangerous-triggers` and Low `adhoc-packages` findings remain unresolved; do not activate the owner controller.
- Isolated D1 Ledger Proof run [46482451693](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46482451693), job `142073102979`: SUCCESS; 9/9 files, 140/140 tests. Same exact merge-result `547b71bffe837401156c63761f9b12b3b61449b7`.
- Empty combined status contexts are not counted as a pass; the named Actions runs and their logs are the evidence.

## Governance and duplicate-branch cleanup
- Active repository ruleset `26550182`, `Основной — verified`: enforcement active; exact selector `refs/heads/Основной`; PR required; 0 required approvals; review-thread resolution required; deletion and non-fast-forward restrictions; no bypass actors; current-user bypass never.
- Classic branch-protection endpoint returned 403 / NOT VERIFIED. Do not conflate it with the active ruleset read.
- PR #188 remains OPEN / DRAFT / UNMERGED; latest verified code head above; formal reviews 0; review threads 0. Its base metadata still references old SHA `565404f...`, while exact merge-result CI used current default `34e8c05...`. Keep this discrepancy visible; do not merge automatically.
- PR #192 was closed unmerged after its exact CI evidence was collected: it was a stale/diverged validation-only stack with a duplicate verifier implementation.
- PR #193 was closed unmerged as a duplicate branch based on an older PR #188 head. The canonical verifier is already in PR #188; no duplicate verifier is to be merged.

## Remaining blockers
- Production trust keyring intentionally empty; no owner-approved public trust root configured.
- No production/controller callsite wires the verifier into D1 admission/lease/fencing; this remains NOT VERIFIED.
- Default branch `.github/workflows/next-event-controller.yml` remains NOT FOUND; live owner `/next` controller activation NOT RUN.
- Zizmor High `dangerous-triggers` and Low `adhoc-packages` unresolved.
- No connected approved executor host: SentinelX inventory last read showed 0 connected hosts; enrolled Mac mini offline and two hosts disabled. Host 3 identity/capabilities/allowlist NOT VERIFIED.
- CODE executor NOT QUALIFIED; free model route NOT QUALIFIED; Gemini roles NOT RUN; hosted D1 writes NOT RUN.

## Metrics and safety
- New runtime dependencies: 0 (built-in Node crypto reused).
- Secrets read: 0; provider/model calls: 0; dispatches: 0; executor launches: 0; hosted D1 writes: 0; deployments: 0; production mutations: 0; paid resources: 0.
- Actual engineering time: NOT MEASURED; no inference from wall-clock session duration.
- Pass 154 disposition: verifier implementation and merge-result CI VERIFIED; production trust/callsite/runtime NOT VERIFIED. Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.

## Next bounded step
1. Perform a focused source audit of the owner/controller-to-D1 admission boundary and design a minimal trusted callsite that loads only controller-owned keyring material and passes the verifier callback; preserve dispatch=false and executionAuthorized=false.
2. Add adversarial D1 integration tests proving unsigned, unknown-key, revoked, expired and mismatched attestations cannot create or lease an executable attempt.
3. Resolve the Zizmor High finding before any controller activation.
4. Reconcile PR #188's stale base metadata with current default through ordinary governance; no bypass or merge until independent review and all acceptance gates pass.

Canonical MediaHub map (separate project): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
