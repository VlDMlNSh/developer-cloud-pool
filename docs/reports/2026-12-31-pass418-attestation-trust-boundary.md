# PASS418 — Artifact attestation feasibility and trust-boundary decision (2026-12-31)

## Status

- GitHub Artifact Attestations feasibility for this public repository on GitHub Free: **SUPPORTED BY CURRENT GITHUB DOCUMENTATION**.
- Mature implementation selected for a future trusted workflow: **GitHub `actions/attest` backed by Sigstore**.
- PASS418 code/workflow integration and live attestation generation: **NOT RUN**.
- Candidate-controlled workflow provenance: **NOT TRUSTED**.
- Independent consumer verification, challenge binding and replay prevention: **NOT IMPLEMENTED / NOT VERIFIED**.
- Contour A: **NOT ACCEPTED**. Contour B: **BLOCKED**.

## Frozen scope and inputs

- PASS417 proof candidate: `67758615cf8b082cef51d621c5687e57aab04f84`, PR #298.
- PASS417 immutable raw-object target: `12b66e3f993286538ee4fcd15df06257c82d85d7`.
- Canonical Cloud Pool branch `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Documentation base: `111ba0a50eeba2d40ce9a64557e60003ebea189a`.
- Scope: current provider feasibility, action identity/pinning, threat analysis, and a fail-closed design decision. No source/workflow change, dispatch, secret access, deployment, merge or production mutation.

## Reuse First

### Selected

1. **GitHub Artifact Attestations / `actions/attest`** — native GitHub workflow attestation integration, backed by Sigstore and in-toto. It binds a subject name/digest to a signed predicate and uses a short-lived Sigstore certificate. Public repositories use the Sigstore public-good instance and a public transparency log.
2. **GitHub CLI `gh attestation verify`** — intended independent verifier, with explicit signer repository/workflow constraints; use a pinned, tested CLI release in a later implementation.
3. **Sigstore/Cosign** — mature alternative for bundle-level verification and explicit certificate identity/OIDC issuer constraints. Retain as an independent interoperability/recovery option, not a second signing system in the first implementation.
4. **Existing PASS415 verifier and PASS417 native Git plumbing** — keep the raw Git object validation; do not write a custom Git pack parser or a custom signing protocol.

### Version and plan evidence

- Repository visibility was re-read as `public`; default branch is `Основной`.
- GitHub documentation states Artifact Attestations are available on all current plans, with GitHub Free/Pro/Team restricted to public repositories. This repository meets the visibility condition; no paid upgrade is required.
- Current `actions/attest` tag `v4` resolved through GitHub Git refs to commit `1e69f48acb82d1966a394da916b4c1698aa569d6`. The action metadata at that commit exposes `subject-path`, custom `predicate-path`/`predicate-type`, `bundle-path`, `attestation-id` and `attestation-url`. Future workflow must pin this full commit SHA, not the mutable tag.
- Required permissions documented for generation: `id-token: write`, `contents: read`, `attestations: write`. Do not add `artifact-metadata: write` unless a separately justified storage-record feature is needed; it is not required for this evidence-only design.

## PASS417 threat review

PASS417 successfully recomputed Git SHA-1 over raw commit/tree objects on a GitHub-hosted runner. Its current workflow is candidate-controlled: the workflow file and proof script live in the candidate branch and are executed from that candidate checkout. Its environment values (`GITHUB_WORKFLOW_REF`, `GITHUB_WORKFLOW_SHA`, run ID and attempt) are emitted as evidence fields, not independently authenticated by a consumer.

Adding `actions/attest` directly to that candidate-controlled workflow would create a genuine signature for an artifact produced by that workflow, but would **not** make the candidate workflow trustworthy. An attacker able to change the workflow or proof script could emit a fabricated evidence JSON and ask the same candidate workflow to attest it. The signature would authenticate the workflow identity and subject digest, not the truth of arbitrary claims inside the predicate. Therefore: do not add attestation permissions to PASS417 and do not treat a signed PASS417 candidate-run report as execution authorization.

## Required trusted design (future implementation gate)

1. **Trusted signer workflow:** create a narrowly scoped reusable workflow in a protected, reviewed canonical revision. Callers must reference it by immutable full commit SHA. The reusable workflow itself must perform the object acquisition and verification using verifier code from that trusted revision; it must not execute a candidate-provided proof script or trust caller-provided evidence JSON.
2. **Caller restrictions:** verify repository identity, allowed event, numeric owner actor identity where appropriate, immutable candidate/target SHA formats, and permitted ref policy. Fail closed on fork, unexpected actor, event, repository, ref, workflow, or input mismatch. Do not rely on a caller's claim that it is trusted.
3. **Attested subject:** generate a deterministic evidence JSON only after trusted code independently verifies the target commit/tree graph. Attest the exact file with SHA-256 as subject. Put target commit SHA, root tree SHA, candidate SHA, manifest digest, workflow run ID/attempt, repository identity, and bounded object counts in a versioned predicate. Never put secrets in the predicate.
4. **Least privilege:** job-level `id-token: write`, `attestations: write`, `contents: read`; no repository/organization secrets; no write token, deploy, D1 or executor permissions.
5. **Independent consumer:** download the exact evidence subject and attestation; verify signature, trusted root/transparency proof, subject digest, expected repository, signer repository, exact reusable workflow path and expected workflow revision/identity. Require the expected predicate type/schema and compare every claim to an independently supplied task contract and immutable target SHA. A successful signature alone is insufficient.
6. **Anti-replay:** bind the evidence to a caller-generated, single-use challenge/nonce and exact run ID + attempt + target SHA. Consumer must atomically record consumed challenges/run attempts and reject reuse, stale evidence, mismatched subjects, and old attempts. Attestations and transparency logs alone do not provide application-level single-use semantics.
7. **Authority separation:** verified provenance is evidence, not permission. Dispatcher must separately evaluate issuer/capability, Task Contract, quota, lease/fencing, policy SHA and approvals. Keep `dispatch=false` and `executionAuthorized=false` until those controls are integrated and independently tested.

GitHub's reusable-workflow guidance explicitly distinguishes the caller workflow from the workflow that performs signing and supports verification constrained to a named signer workflow/repository. The trusted workflow identity and its immutable revision must therefore be part of the consumer policy, not inferred from a run summary or caller-supplied environment string.

## Verification performed in PASS418

- Re-read canonical branch ref and SHA.
- Re-read PASS417 PR #298 metadata, body, reviews and push workflow runs. PR #298 remains OPEN/DRAFT/UNMERGED; formal reviews endpoint returned an empty array.
- Re-read Ruleset #26550182: ACTIVE on `refs/heads/Основной`; PR required; deletion/non-fast-forward prohibited; review-thread resolution required; configured approvals 0; no bypass actors; current-user bypass never.
- Confirmed canonical `.github/workflows/gemini-batch-dispatch-controller.yml` is absent (404); Gemini dispatch remains NOT RUN.
- Re-read PASS417 workflow and script at immutable candidate SHA. Workflow currently has `contents: read` only and does not request OIDC or attestation permissions.
- Re-read `actions/attest` v4 tag and action metadata at resolved commit SHA.
- No attestation was generated and no CLI verification was run. No source tests were changed or run in this docs-only pass.

## Risks and open gates

- The trusted reusable workflow must first exist in a reviewed/protected canonical revision; current canonical HEAD does not contain it.
- Public repository support is confirmed from current docs, but actual entitlement/API behavior has not been exercised. Runtime proof remains NOT RUN.
- `gh attestation verify` and offline trusted-root verification need a separate exact-version reproducibility test.
- Need a trusted mechanism for challenge creation and atomic consumption; no durable anti-replay ledger is implemented.
- PASS415 verifier supports Git SHA-1 object format only; Git SHA-256 object format remains fail-closed/unsupported.
- PASS417's pinned target has zero symlinks, so its symlink verification branch remains unexercised in live runtime.
- PRs #298–#294 remain unmerged; independent formal reviews remain absent for #298.

## Metrics

- Source/workflow files changed: 0.
- Documentation files planned: report, checkpoint and Context Window.
- Dependencies added: 0.
- Attestation generation/verification runs: 0 (NOT RUN by design).
- Gemini/executor dispatches: 0.
- Secret values read: 0.
- Hosted D1 writes: 0.
- Cloudflare writes/deployments: 0.
- Production changes / merges: 0.
- Actual engineering wall time: NOT RECORDED.
- Critical path: protected trusted workflow → attested evidence subject → independent verification/policy → challenge/anti-replay state → producer and safe write-boundary integration → executor/runtime qualification.

## Next

PASS419 — prepare a trusted reusable runner-proof workflow as a separate reviewable change, but do not grant signing permissions until the workflow itself is in the protected canonical revision. Add synthetic adversarial tests for caller spoofing, candidate-script substitution, wrong signer workflow/repository/ref, altered subject digest, predicate mismatch, stale run attempt and nonce replay. Then run an end-to-end attestation only from that trusted workflow and verify it independently with a pinned verifier. No executor integration or dispatch.

## References

- GitHub Artifact Attestations overview: https://docs.github.com/en/actions/concepts/security/artifact-attestations
- GitHub plan availability and generation requirements: https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations
- GitHub offline verification: https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/verify-attestations-offline
- GitHub reusable workflow signer policy: https://docs.github.com/en/enterprise-cloud@latest/actions/how-tos/secure-your-work/use-artifact-attestations/increase-security-rating
- actions/attest: https://github.com/actions/attest
- actions/attest pinned source: https://github.com/actions/attest/tree/1e69f48acb82d1966a394da916b4c1698aa569d6
- Sigstore Cosign verification: https://docs.sigstore.dev/quickstart/quickstart-cosign/
- PASS417 PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/298
- Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
