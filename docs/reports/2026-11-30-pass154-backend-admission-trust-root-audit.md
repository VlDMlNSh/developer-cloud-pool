# Pass 154 — backend admission and attestor trust-root integration audit

Date: 2026-11-30

## Target and scope

- Contour A only.
- Default branch `Основной` HEAD: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Current implementation branch reviewed: PR #188, `feat/pass124-readonly-owner-next-controller-2026-11-28` @ `7be5d093521fe24105621fa696392b868e690af1`.
- Read-only review of admission policy, Ed25519 verifier, trust keyring, current supervisor/worker integration and CI.

## Important clarification

The admission policy is not missing from the project. It is implemented on PR #188 and absent from default because that large PR remains Draft/unmerged. PR #191 is the normal corrective PR that removed only the accidentally direct-committed test file from default; it is merged by commit `34e8c055...`. No branch-protection bypass is implied.

## Findings

### Admission policy — implemented, not integrated

Source `scripts/executor-backend-policy.mjs` (blob `41d854c4023d68e423d57deb96a1a41e76efc785`) validates:

- fixed profile `jarvis-code-sandbox-v1`;
- task, backend and host identity; target Git SHA and runtime SHA-256 digest;
- trusted time, expiry and bounded attestation age;
- `QUALIFIED` state and `microvm|dedicated-host` isolation classes;
- mandatory kernel/workspace/process/network/filesystem/non-root/resource/secret/audit capabilities;
- digest-bound evidence and strict own-property/plain-record structures;
- mandatory injected signature verifier.

The evaluator's positive result still explicitly carries `dispatch=false` and `executionAuthorized=false`. It is eligibility evaluation, not execution authorization.

Tests blob `7021069b0f4d147f0f620f761768a3b74b68ec92` covers malformed/missing/unqualified records, shared-kernel rejection, missing capabilities/evidence, stale/expired/future-skewed records, invalid runtime/evidence digests, unavailable/false/throwing verifier, prototype inheritance and arrays.

### Ed25519 verifier — cryptographic primitive implemented, trust root empty

Source `scripts/backend-attestation-verifier.mjs` (blob `91d6d6014792afbc6ee0ec19b94e1444b34fdf21`) uses Node.js built-in `node:crypto`; no external crypto package. It implements domain-separated canonical tuple bytes, SHA-256 digest recomputation, Ed25519 signature verification, exact key/record schemas, key validity and revocation checks.

Tests blob `15299bc7c6fd2f5ff58cfe39b5bc09feb7fe9bcf` includes RFC 8032 test vector, generated ephemeral key-pair positive test, tampering, wrong key/issuer, unknown key ID, expired/not-yet-valid/revoked key, malformed registry and exact-schema tests.

Controller-owned keyring `scripts/trusted-backend-attestor-keyring.mjs` (blob `e077d186bd1bd35d12ed6254b8ce63dd70ef660b`) is intentionally an empty frozen object. Therefore the production verifier rejects every attestation until a public trust root is separately authenticated and approved. This is the correct fail-closed state; do not populate it from API/task/agent data.

### Missing controller composition / integration

- `scripts/pool-supervisor.mjs` remains heartbeat-only and only rejects legacy dispatch if the retired gate is set true.
- `.github/workflows/pool-supervisor.yml` only checks retired-dispatch state.
- `.github/workflows/pool-worker.yml` is inert and exits non-zero; no task execution.
- No trusted controller callsite was found that obtains backend attestation from a controller-owned source, obtains trusted time, invokes the keyring-backed verifier, invokes admission evaluator and persists deny-only evidence.
- Therefore no actual backend is admitted and no dispatch is authorized. Admission integration is NOT VERIFIED / NOT QUALIFIED.

## CI / governance

- PR #188: OPEN/DRAFT/UNMERGED, current head `7be5d093521fe24105621fa696392b868e690af1`, formal reviews 0.
- Latest Pool Contract run `46483709446`, job `142077588231`: SUCCESS. Workflow audit, dispatch-disabled assertion, read-only capability survey, YAML, contract validator and Docker smoke steps succeeded.
- Latest D1 run `46483709645`: SUCCESS (local Workers/D1 test harness only; not hosted D1 production qualification).
- PR #191: MERGED normally; it removes the accidental direct-committed test file from default branch. The policy implementation itself remains on PR #188.
- PR #192: validation-only Pass153 PR CLOSED/UNMERGED; its status does not make its changes merged.
- Current detailed ruleset and persistent `POOL_DISPATCH_ENABLED` value: NOT VERIFIED in this pass.

## Reuse First

Reuse Node.js built-in Ed25519 crypto, existing admission policy, existing controller envelope/D1 verifier patterns and existing read-only Pool Contract CI. Do not add a crypto dependency, do not invent a production public key, and do not enable dispatch.

## Safety / metrics

- Code changes: 0; dependencies added: 0.
- Secrets/private keys read: 0; provider/model calls: 0; dispatches: 0; executor launches: 0; hosted D1 writes: 0; deployments/merges in this pass: 0; paid resources: 0.
- D1 tests in Pass154: NOT RUN; this was a source/integration audit.
- Gemini roles: NOT RUN; Claude Code: NOT RUN.
- Actual engineering time: NOT MEASURED.

## Status

- Admission policy source and adversarial test implementation: VERIFIED on PR #188 branch.
- Ed25519 verifier source and cryptographic test implementation: VERIFIED on PR #188 branch.
- Production trust root: intentionally EMPTY; production signature trust NOT QUALIFIED.
- Trusted controller callsite: NOT VERIFIED.
- CODE executor: NOT QUALIFIED.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: DEFERRED.

## Next bounded step

Implement a read-only controller composition that accepts only controller-owned backend-attestation records and trusted time, uses the empty-by-default keyring, evaluates admission, and emits deny-only evidence. Keep `dispatch=false` and `executionAuthorized=false`. Any real key requires owner-approved out-of-band authentication and independent review.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
