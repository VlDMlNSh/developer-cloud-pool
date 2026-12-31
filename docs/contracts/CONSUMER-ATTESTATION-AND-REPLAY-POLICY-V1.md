# PASS422 — Consumer-side attestation and replay policy contract

**Date:** 2026-12-31  
**Status:** DESIGN REVIEW COMPLETE / IMPLEMENTATION NOT RUN / NOT QUALIFIED  
**Contour:** A only  
**Dispatch / execution authorization:** MUST remain false

## 1. Frozen scope and inputs

- Target branch: `security/pass421-event-policy-and-validator-2026-12-31`.
- Target SHA: `e9e7a7bb6b00d7af5032a554bcd3ca41b3271a61`.
- Canonical branch `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- PASS421 PR #301: OPEN / DRAFT / UNMERGED; exact current head `e9e7a7bb6b00d7af5032a554bcd3ca41b3271a61`.
- PASS421 exact-head CI run `53023228192`: SUCCESS; Pool Contract Validation job `164181324994`; trusted reusable proof job `164181325718`; browser lifecycle job `164181327085`: SKIPPED.
- PASS419 immutable reusable workflow revision currently pinned by PASS421: `9a385d122500d2a7e4481b2cdd115d7d9e11410c`.
- No implementation, signing, permissions change, D1 mutation, dispatch, merge or deployment is included in this pass.

## 2. Reuse First decision

### REUSE — GitHub Artifact Attestations and GitHub CLI

Use the official GitHub Artifact Attestations format and `gh attestation verify` as the cryptographic verification engine. It fetches attestations for a concrete file through the GitHub API, verifies the Sigstore trust material and offers strict repository, signer workflow, signer digest, source digest, source ref and predicate-type selectors. Its JSON output exposes the verified certificate, verified timestamps and parsed in-toto statement for a separate policy layer.

Sources:
- https://cli.github.com/manual/gh_attestation_verify
- https://docs.github.com/en/actions/concepts/security/artifact-attestations
- https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/increase-security-rating

**Security floor:** do not use GitHub CLI versions `2.101.0` or earlier for this policy. The 2026-09-30 advisories document two relevant policy bypasses fixed in `2.102.0`: signer-workflow prefix matching and case-insensitive source-ref comparison. Pin a reviewed CLI release at or above `2.102.0` by immutable release asset digest; do not rely on whatever version happens to be preinstalled on a runner.

Advisories:
- https://github.com/cli/cli/security/advisories/GHSA-wjmr-j3rp-mh2g
- https://github.com/cli/cli/security/advisories/GHSA-4mq3-hpgx-9cx8

### REUSE — actions/attest and Sigstore

Producer candidate remains `actions/attest@v4`, previously reviewed immutable action commit `1e69f48acb82d1966a394da916b4c1698aa569d6`. It creates an in-toto statement whose subject is bound to a digest and signs it with a short-lived Sigstore certificate. The official action requires `id-token: write`, `attestations: write`, and `artifact-metadata: write` for the documented attestation-storage mode.

Source: https://github.com/actions/attest

No permissions are enabled in PASS422. These permissions are a later, separately gated change and must be confined to the immutable trusted reusable workflow job, not granted to arbitrary candidate-controlled jobs.

### ADAPT — existing PASS419 trusted reusable workflow

Retain the existing immutable reusable workflow as the trusted builder. The caller must not provide the evidence JSON, predicate JSON, artifact path, signer identity or policy parameters as untrusted workflow inputs. The trusted workflow must independently derive the event-bound target SHA, generate the evidence itself, validate every claim before signing, and attest the exact evidence file.

### ADAPT — existing D1 atomic admission proof

The canonical branch contains normative A0/D1 admission contracts and historical isolated proof reports describing atomic batch, immutable admission records, unique approval/idempotency bindings and durable read-back. These are design/research assets, not a deployed authoritative database. Reuse their transaction patterns; do not claim their old unmerged proof branches or historical CI runs are current production state.

References:
- `docs/contracts/QUALIFIED-ROUTE-EVIDENCE-AND-ATOMIC-A0-D1-ADMISSION.md`
- `docs/design/D1-ATOMIC-ADMISSION-MINIMAL-MIGRATION-PLAN.md`
- `docs/reports/2026-11-15-atomic-a0-d1-admission-implementation.md`
- `docs/reports/2026-11-16-next-admission-ledger-verification.md`

### BUILD — narrow Cloud Pool consumer policy

Build only the project-specific policy adapter and replay-consumption transaction after the upstream verification output schema and authoritative state store are qualified. Do not reimplement Sigstore certificate, DSSE, Rekor or timestamp verification in bespoke JavaScript.

## 3. Trust decomposition — mandatory

The consumer must treat verification as three separate gates:

1. **Cryptographic verification:** `gh attestation verify` verifies the artifact bytes, Sigstore certificate chain, OIDC issuer and transparency/timestamp material against trusted roots.
2. **Identity and source policy:** the command must constrain the repository, exact reusable signer workflow, signer workflow digest, source commit digest, source ref and exact predicate type. A zero exit code without all expected selectors is insufficient.
3. **Application claim policy:** a separate strict policy evaluates the parsed JSON. GitHub documents that only `verificationResult.signature.certificate` and `verificationResult.verifiedTimestamps` contain values that cannot be manipulated by the originating workflow; `statement.predicate` is user-controllable. Therefore no predicate field is trusted merely because the statement is signed.

The reusable workflow is the trusted builder boundary. The predicate is admissible only when its required claims are recomputed or independently checked inside that trusted workflow and corroborated by certificate claims / authenticated GitHub run metadata. A valid signature does not make arbitrary predicate claims true.

## 4. Normative evidence subject

- Subject must be the exact `pass419-evidence.json` byte sequence generated inside the immutable trusted workflow.
- Compute SHA-256 over those exact bytes immediately before attestation.
- The attestation subject must contain exactly one accepted subject with `sha256` equal to that locally computed digest. Reject missing, duplicate, additional ambiguous or mismatched subjects.
- The consumer must download the artifact from the exact workflow run/attempt and hash the downloaded bytes independently before calling `gh attestation verify`.
- The artifact ZIP digest, Actions artifact ID, artifact name, or a digest of a different archive is not a substitute for the inner evidence JSON subject digest.
- The policy version and evidence schema version must be explicit, allowlisted and bound into the admission record.

## 5. Normative signer and source identity

Expected policy constants must be owned by trusted consumer code/configuration, never by the artifact or candidate branch:

- Attestation repository: `VlDMlNSh/developer-cloud-pool`.
- OIDC issuer: `https://token.actions.githubusercontent.com`.
- Signer repository: `VlDMlNSh/developer-cloud-pool`.
- Signer workflow path: `.github/workflows/pass419-trusted-runner-proof.yml`.
- Signer workflow digest: exact immutable reusable workflow SHA approved by governance; currently PASS421 references `9a385d122500d2a7e4481b2cdd115d7d9e11410c`. This is a candidate pin, not yet canonical or accepted.
- Source digest: exact event-bound candidate commit SHA from PASS419 event policy.
- Source ref: exact expected ref from authenticated event context; comparisons must be case-sensitive.
- Predicate type: one new, versioned project URI, not generic SLSA provenance unless the selected predicate schema is actually SLSA v1.
- Runner policy: deny self-hosted runners for this proof unless a later, separately qualified executor profile explicitly allows one.

The consumer command must use the exact expected selectors, conceptually:

```sh
gh attestation verify ./pass419-evidence.json \
  --repo VlDMlNSh/developer-cloud-pool \
  --signer-workflow VlDMlNSh/developer-cloud-pool/.github/workflows/pass419-trusted-runner-proof.yml \
  --signer-digest <approved-immutable-workflow-digest> \
  --source-digest <event-bound-candidate-digest> \
  --source-ref <exact-event-bound-ref> \
  --predicate-type <exact-project-predicate-uri> \
  --cert-oidc-issuer https://token.actions.githubusercontent.com \
  --deny-self-hosted-runners \
  --format json
```

This is a policy shape, not an executable invocation yet. The exact accepted digest encoding and certificate field mapping must be proven with a real, non-authoritative staging attestation in a later gated pass. The consumer must additionally inspect JSON output and reject any mismatch; CLI selectors are not a replacement for full application policy.

## 6. Certificate / verified timestamp policy

From the verified CLI JSON, the consumer must require and validate:

- exactly one matching attestation result;
- expected OIDC issuer;
- expected source repository owner and repository identity;
- exact signer workflow SAN / identity, not a prefix;
- signer workflow digest equal to the governance-approved immutable SHA;
- source repository digest equal to the event-bound candidate SHA;
- exact source ref (case-sensitive);
- valid verified timestamp evidence and supported transparency-log / timestamp-authority verification;
- GitHub-hosted runner identity where the certificate schema exposes it;
- run invocation URI resolving to the expected repository, workflow run ID and run attempt, independently confirmed via GitHub API;
- certificate and statement schema fields are present exactly once and have expected types.

Fail closed on unknown certificate extension schemas, missing run identity, multiple ambiguous verification results, unrecognized issuer, expired/unsupported policy version, malformed digest, unsupported algorithm, missing timestamp evidence or CLI version below the security floor.

Do not infer signer workflow SHA from predicate text. Do not use a mutable tag or branch as signer identity. Do not accept caller-supplied run IDs as authority.

## 7. Predicate policy — claims that require independent corroboration

The project predicate should be intentionally small and versioned. Minimum fields:

- `schemaVersion`;
- `policyVersion`;
- `repositoryId` and canonical repository name;
- `eventName` and accepted event action;
- `candidateSha`, `baseSha`, and `targetSha`;
- `trustedWorkflowPath` and `trustedWorkflowSha`;
- `workflowRunId` and `workflowRunAttempt`;
- `evidenceSubjectSha256`;
- `manifestSha256`;
- bounded Git object counts and verification result;
- explicit `provenanceStatus`, `dispatch`, and `executionAuthorized` values.

Rules:

- Recompute candidate/base/target SHA from the authenticated GitHub event and compare with trusted workflow context.
- Compare trusted workflow path/SHA with actual `job.workflow_*` context from inside the called reusable workflow.
- Compare run ID/attempt with certificate run invocation identity and GitHub API run metadata.
- Recompute the evidence subject digest from the exact file bytes.
- Recompute or verify manifest digest from the manifest bytes; do not trust a predicate-only digest.
- Require `provenanceStatus=VERIFIED` only after consumer verification succeeds; until then the producer's evidence must remain `NOT_VERIFIED`.
- Require `dispatch=false` and `executionAuthorized=false` throughout this proof-only phase.
- Reject unknown fields and unsupported schema versions. No permissive forward compatibility for authority-bearing claims.

A predicate is a signed assertion, not an independent source of truth. Any field not independently derived or checked remains informational only.

## 8. Anti-replay and durable consumption contract

Cryptographic verification does not prevent an otherwise valid attestation from being replayed. A verified proof must be consumed atomically against the admission identity.

### Proposed immutable replay identity

The trusted consumer must derive, not accept from task input:

- `repositoryId`;
- `workflowRunId`;
- `workflowRunAttempt`;
- `signerWorkflowSha`;
- `targetSha`;
- `evidenceSubjectSha256`;
- `predicateType`;
- `policyVersion`;
- `admissionId` / exact logical task identity.

The stable replay key must be computed from a canonical, length-delimited encoding of these values with a domain separator and SHA-256. Do not concatenate unescaped strings. Canonical encoding and key version must be frozen and tested before implementation.

### Required storage invariants

In the same authoritative database transaction that consumes the owner approval and creates the admission/task/attempt/outbox records:

1. Insert an append-only attestation-consumption row containing replay key, subject digest, signer workflow SHA, run ID/attempt, target SHA, predicate type, policy version, admission ID, verified-at timestamp and verification receipt digest.
2. Enforce unique replay key and unique `(repository_id, workflow_run_id, workflow_run_attempt)` for this proof profile.
3. Enforce one attestation consumption per admission and one admission per approval according to the existing admission contract.
4. Conditionally require the expected target SHA, task key, profile, approval envelope digest and route-evidence digest to match.
5. Read back the committed row and all bound task/attempt/outbox rows before returning queue-only success.
6. On duplicate key, return the existing result only if every immutable binding is byte-for-byte identical; otherwise deny and raise a security audit event.
7. On ambiguous commit, do not dispatch. Resolve by durable read-back using the deterministic replay key; never blindly create a second attempt.
8. Keep dispatch and execution authorization false until separate execution admission and lease/fencing qualification is complete.

A unique constraint plus a single D1 `batch()` is the proposed proof boundary, subject to runtime-specific atomicity/concurrency tests. No hosted D1 operation or production schema mutation is authorized by this document.

### Required adversarial tests before implementation can be qualified

- exact same attestation submitted twice: one durable consumption; deterministic idempotent read-back;
- same run ID with different run attempt: distinct identity only if a trusted GitHub run-attempt record confirms it;
- same run attempt replayed against a different task, approval, profile or target SHA: deny;
- same subject digest with different signer workflow SHA: deny;
- same signer identity with different source commit SHA/ref: deny;
- predicate substitution while certificate remains valid: deny;
- valid signature over wrong evidence bytes: deny;
- artifact ZIP digest substituted for inner JSON digest: deny;
- stale or revoked policy version: deny;
- two concurrent consumers: exactly one transaction winner;
- crash before commit: no consumption;
- lost acknowledgement after commit: read-back resolves the single record;
- approval consumed but attempt/outbox insertion fails: whole transaction rolls back;
- revoked signer/workflow revision or changed governance pin: deny;
- unknown certificate extension, missing timestamp, ambiguous attestation result: deny.

## 9. Critical newly verified CLI vulnerabilities

The current GitHub CLI manual documents a JSON policy interface and explicitly warns that predicate values are user-controllable. More importantly, two relevant security advisories published 2026-09-30 report policy-check bypasses in GitHub CLI versions through 2.101.0:

- `--signer-workflow` accepted SAN prefixes instead of requiring a complete identity.
- `--source-ref` compared refs case-insensitively even though Git refs are case-sensitive.

Both advisories list 2.102.0 as the patched version. Consequently, an unpinned runner-provided `gh` binary or any version below 2.102.0 is a hard rejection. PASS423 must pin a reviewed release asset and its digest, and add regression fixtures for both historical bypasses before any verifier can be qualified.

## 10. Decision and non-goals

- Selected route: GitHub CLI verifier + strict local post-policy + trusted reusable producer + atomic D1 replay consumption.
- `actions/attest` remains the candidate producer, immutable action SHA from PASS418; not invoked in this pass.
- Cosign remains a valid alternative for offline Sigstore bundle verification, but adds a second CLI/policy surface; defer unless offline verification becomes a requirement.
- No cryptographic verifier was implemented here.
- No attestation was created.
- No OIDC or attestation permissions were enabled.
- No D1 schema or database was changed.
- No dispatch, worker execution, merge, deployment, provider call or production mutation occurred.

## 11. Next bounded pass

PASS423 — implement and adversarially test a pure consumer policy adapter for the documented `gh attestation verify --format json` result, after pinning a reviewed GitHub CLI release at or above 2.102.0 by asset digest. Tests must cover certificate identity exactness, signer workflow digest, source digest/ref case sensitivity, verified timestamps, predicate allowlist, subject digest binding, multiple/ambiguous results and malformed/unknown schema. The helper must explicitly state that it consumes already-verified CLI output and is not itself a cryptographic verifier. Do not enable signing permissions or dispatch.

