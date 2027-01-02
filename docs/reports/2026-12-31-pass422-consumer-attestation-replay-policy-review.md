# PASS422 — Consumer-side attestation and replay policy review

Date: 2026-12-31  
Status: **SUCCEEDED — design contract published; implementation NOT RUN; no execution authority**.

## Frozen source state

- Target branch: `security/pass421-event-policy-and-validator-2026-12-31`.
- Target SHA: `e9e7a7bb6b00d7af5032a554bcd3ca41b3271a61`.
- Canonical `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- PASS421 branch HEAD at start: `e9e7a7bb6b00d7af5032a554bcd3ca41b3271a61`.
- PASS421 PR #301: OPEN/DRAFT/UNMERGED, no formal reviews.
- Exact-head run `53023228192`: SUCCESS; validation job `164181324994`, trusted reusable proof job `164181325718`; browser lifecycle job `164181327085` SKIPPED.
- PASS419 immutable workflow revision pinned by PASS421: `9a385d122500d2a7e4481b2cdd115d7d9e11410c`.

## Reuse First

- REUSE: GitHub Artifact Attestations and GitHub CLI `gh attestation verify` for Sigstore cryptographic verification, source/signer selectors and structured JSON result.
- REUSE: `actions/attest@v4` producer candidate at the previously reviewed immutable SHA `1e69f48acb82d1966a394da916b4c1698aa569d6`; not invoked and no permissions granted.
- ADAPT: PASS419 trusted reusable workflow as the builder boundary; it must generate and validate the evidence itself, not accept candidate-controlled evidence or predicate data.
- ADAPT: existing isolated D1 atomic admission proof patterns for uniqueness, transaction boundaries, immutable bindings and read-back; historical proof code is not canonical production state.
- BUILD: project-specific strict post-verification policy and atomic attestation-consumption adapter in a later pass. Do not reimplement Sigstore cryptography.
- Cosign remains an offline-verification alternative, deferred to avoid a second verifier/policy surface absent an offline requirement.

## Principal findings

1. A successful signature only binds a subject digest to a signed statement. It does not prove that arbitrary predicate claims are true.
2. GitHub documents only certificate and verified timestamp material as unmodifiable by the originating workflow; predicate content is user-controllable. Trusted builder isolation and consumer-side policy are mandatory.
3. The consumer must hash the exact inner evidence JSON bytes. Actions ZIP digest/artifact ID/outer archive digest cannot substitute for that subject digest.
4. The reusable workflow itself is the signer identity; signer workflow path and immutable workflow digest must be checked.
5. The consumer must verify certificate issuer/repository/workflow identity, source commit digest/ref, exact predicate type, timestamp/transparency evidence, and correlate run ID/attempt with GitHub API metadata.
6. Cryptographic validity does not prevent replay. Consume proof identity atomically with approval/admission/task/attempt/outbox state, with unique replay key and exact immutable binding. Duplicate identical request may resolve by read-back; conflicting replay must deny.
7. No caller-supplied run ID, lock boolean, task claim or predicate field grants authority.

## New critical security finding — GitHub CLI versions <= 2.101.0

Two GitHub CLI security advisories published 2026-09-30 identify relevant verification-policy bypasses:
- GHSA-wjmr-j3rp-mh2g: signer workflow matching accepted a SAN prefix rather than complete workflow identity.
- GHSA-4mq3-hpgx-9cx8: source-ref comparison was case-insensitive although Git refs are case-sensitive.
- Both advisories list 2.102.0 as the patched version.

Therefore any consumer must reject gh CLI versions below 2.102.0, pin a reviewed release asset by immutable digest, and include regression fixtures for both historical bypasses before qualification.

## Published artifact

- Contract: `docs/contracts/CONSUMER-ATTESTATION-AND-REPLAY-POLICY-V1.md`.
- Contract commit: `da5d2b91ac7b8f6274688f2eba056e768ecc5c64`.
- Branch: `security/pass422-consumer-attestation-replay-contract-2026-12-31`.
- Contract specifies trusted builder, inner evidence subject, signer/source policy, certificate and timestamp checks, predicate allowlist, atomic replay-consumption requirements, negative tests, and explicit non-goals.

## Verification and limitations

- Source state and exact-head PASS421 CI rechecked through GitHub API.
- GitHub CLI manual and official security advisories reviewed.
- Existing canonical A0/D1 contract, migration plan, atomic admission report and prior admission/replay reports inspected.
- PASS422 implementation tests: NOT RUN (documentation/design-only pass).
- PASS422 workflow CI: NOT RUN (docs-only path is not a Pool Contract Validation trigger).
- PASS421 source CI remains SUCCESS on exact HEAD `e9e7a7bb6b00d7af5032a554bcd3ca41b3271a61`.
- No attestation produced; no cryptographic consumer verifier implemented.
- No permissions changed; no secret values read; no D1 database/schema changed; no dispatch; no merge; no deployment; no provider/model call.
- Actual engineering wall time: NOT RECORDED.
- Estimated engineering time: NOT RECORDED.

## Governance snapshot

- Ruleset #26550182 ACTIVE; required approving review count 0; no required status checks in the returned rules; bypass actors none.
- PR #301 formal reviews: 0.
- PR #299 formal reviews: 0.
- Gemini controller workflow absent from canonical workflow directory; Gemini dispatch NOT RUN.
- Cloudflare writes/deploy remain BLOCKED by account identity mismatch.
- Contour A NOT ACCEPTED; Contour B BLOCKED.

## Next bounded step

PASS423 — implement a pure post-cryptographic consumer policy adapter for the documented `gh attestation verify --format json` result, using a reviewed GitHub CLI release >=2.102.0 pinned by asset digest. The helper must clearly state that it consumes already-verified output and is not a cryptographic verifier. Add adversarial tests for certificate identity, signer digest, source digest/ref exactness, timestamp, predicate allowlist, subject digest, multiple results and malformed/unknown schema. Keep signing permissions and dispatch disabled.

Sources:
- https://cli.github.com/manual/gh_attestation_verify
- https://docs.github.com/en/actions/concepts/security/artifact-attestations
- https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/increase-security-rating
- https://github.com/cli/cli/security/advisories/GHSA-wjmr-j3rp-mh2g
- https://github.com/cli/cli/security/advisories/GHSA-4mq3-hpgx-9cx8
- https://github.com/actions/attest
