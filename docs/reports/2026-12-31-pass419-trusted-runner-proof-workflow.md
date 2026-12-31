# PASS419 — Trusted reusable runner proof workflow (2026-12-31)

## Status

- Reusable workflow implementation: **SUCCEEDED** (candidate branch).
- Candidate-source separation: **IMPLEMENTED** — verifier is checked out from the called reusable workflow's immutable revision, not from caller candidate code.
- Event binding: **IMPLEMENTED** for same-repository PRs targeting `Основной` and pushes to canonical `Основной`.
- Adversarial unit tests: **VERIFIED — 5/5 PASS**.
- End-to-end runner execution: **VERIFIED** at exact candidate SHA by GitHub-hosted runner.
- Attestation generation / independent consumer verification / anti-replay: **NOT RUN / NOT IMPLEMENTED**.
- Provenance: **NOT VERIFIED**; dispatch=false; executionAuthorized=false.
- Contour A: **NOT ACCEPTED**. Contour B: **BLOCKED**.

## Frozen scope

- Canonical target SHA: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd` (`Основной`).
- Candidate branch: `security/pass419-trusted-runner-workflow-2026-12-31`.
- Candidate branch final tested HEAD: `3fed32f4144524b05f1066863783de33c6f42417`; PR #299.
- Called reusable workflow immutable candidate revision: `6264e1ed69aa5adb5982ae1c12fa3b7a4c61de44`.
- Existing Pool Contract Validation workflow pins the called workflow by this full SHA.
- Scope: build a read-only reusable workflow that independently checks out its own code at the called-workflow SHA, binds the target commit to the GitHub event payload, verifies bounded raw Git commit/tree/blob object hashes, runs synthetic adversarial tests and uploads a non-authoritative evidence artifact.
- No signing, OIDC, attestation permission, executor, dispatcher, file-write integration, secret, hosted D1, Cloudflare write/deploy, production change or merge.

## Reuse First

- Native Git object database and `git cat-file` for raw object acquisition; no custom pack parser.
- Node.js built-in `crypto`, `Buffer`, `TextDecoder` and `node:test`; no third-party dependency.
- GitHub reusable workflow context (`job.workflow_repository`, `job.workflow_file_path`, `job.workflow_ref`, `job.workflow_sha`) for the identity of the called workflow. These are distinct from caller context; current GitHub documentation explicitly exposes the called workflow identity in the `job` context.
- Pinned `actions/checkout` commit `11bd71901bbe5b1630ceea73d27597364c9af683`.
- Pinned `actions/upload-artifact` v4 resolved commit `ea165f8d65b6e75b540449e92b4886f43607fa02`.
- No new dependencies or paid services.

## Implementation

Added:
- `.github/workflows/pass419-trusted-runner-proof.yml` — reusable workflow, `workflow_call` only, top-level `contents: read`, Ubuntu 24.04, 8-minute timeout.
- `.github/workflows/pool-contract-validation.yml` — existing PR validation workflow now invokes the reusable workflow pinned to `6264e1ed69aa5adb5982ae1c12fa3b7a4c61de44`. A separate new caller workflow was removed because GitHub did not schedule newly introduced workflow files before merge.
- `scripts/pass419-trusted-runner-proof.mjs` — self-contained bounded Git object verifier.
- `scripts/pass419-trusted-runner-proof.test.mjs` — synthetic parser/hash adversarial tests.

### Trust separation

1. The reusable workflow reads its own called-workflow identity from the GitHub `job` context and requires exact repository, workflow path, workflow SHA and `repository/path@SHA` reference.
2. It checks out source from `job.workflow_repository` at `job.workflow_sha`, then verifies the local checkout HEAD equals that SHA.
3. It does not execute or checkout candidate-provided verifier code.
4. For pull requests it accepts only same-repository PRs whose base repository is this repository and whose base branch is `Основной`; target SHA and base SHA come from the GitHub event payload. Fork PRs fail closed. For push events it accepts only the canonical `refs/heads/Основной` and requires event `after` to equal `github.sha`.
5. It fetches the immutable target commit SHA into the trusted checkout's Git object database.
6. It verifies canonical Git SHA-1 framing for the target commit, every reachable tree and every reachable blob; parses raw tree serialization; traverses with cycle, duplicate path and resource bounds; records gitlink IDs without pretending that submodule objects were acquired.
7. It emits a deterministic manifest digest and a short-lived evidence artifact (7-day retention). Evidence is explicitly non-authoritative.

### Bounds

- Commit object: 1 MiB.
- Tree object: 8 MiB.
- Blob object: 16 MiB.
- Total unique object bytes: 128 MiB.
- Unique objects: 100,000.
- Tree occurrences: 10,000.
- Tree entries: 100,000.
- Tree depth: 64.
- Path: 4,096 UTF-8 bytes; each component <=255 bytes.
- Unsupported object format (including Git SHA-256 64-hex IDs), invalid UTF-8 names, unsupported modes, unsafe names, over-limit objects, missing objects and malformed object data fail closed.

### Deliberate authority boundary

- No `id-token: write`, no `attestations: write`, no secrets and no deployment permissions.
- Evidence `provenanceStatus=NOT_VERIFIED`; `dispatch=false`; `executionAuthorized=false`.
- Attestation must be added only after the reusable workflow has been reviewed and merged into the protected canonical branch. A successful test of a workflow on its own PR branch is not a trusted production provenance event.
- Consumer-side signature/predicate verification and atomic nonce/run-attempt consumption are not implemented. GitHub Artifact Attestations alone do not supply application-level replay prevention.
- Gitlink/submodule commit objects are recorded but not traversed; the proof covers the superproject object graph only.
- Symlink blobs are included in blob hash verification, but no symlink-specific target safety policy is asserted here.

## Verification plan and current evidence

- Source/workflow files and tests are committed to the candidate branch.
- The existing `Pool Contract Validation` PR workflow invokes the reusable workflow pinned to immutable commit `6264e1ed69aa5adb5982ae1c12fa3b7a4c61de44`, not a mutable branch/tag.
- Synthetic tests cover canonical Git object framing, forged SHA rejection, commit root-tree cardinality/shape, valid file/directory/symlink/gitlink modes, malformed tree records, unsupported modes, duplicate/unsafe names, invalid UTF-8 and truncated object IDs.
- Exact-head run [53020891147](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53020891147) completed SUCCESS at candidate SHA `3fed32f4144524b05f1066863783de33c6f42417`. Reusable job [164173603523](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53020891147/job/164173603523) and workflow/security validation job [164173602606](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53020891147/job/164173602606) both SUCCESS; browser smoke SKIPPED by design.
- Node adversarial tests: 5/5 PASS. Reusable workflow identity checks, checkout-at-called-workflow-SHA, checkout HEAD equality, event target/base SHA binding, immutable target acquisition, full bounded object graph, evidence assertions and artifact upload all PASS.
- Evidence: target/candidate SHA `3fed32f4144524b05f1066863783de33c6f42417`; base SHA `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`; called workflow SHA `6264e1ed69aa5adb5982ae1c12fa3b7a4c61de44`; root tree `d91cea60c26eda476d649e11dde99a2f825dbaf9`; 17 unique trees / 17 occurrences; 74 unique blobs; 90 entries; 0 symlinks; 0 gitlinks; 837,982 unique object bytes; manifest SHA-256 `26ac6b01a2f57d962170798b18fa6373d8fa954c4418a5f78e8ca08ff6586e70`.
- Evidence artifact ID `18352098017`, 714 bytes, 7-day retention, artifact ZIP digest `sha256:dbb554f956b329bb92a909fe0a4a0c4ce38f2d9b9f5d1dfd8fdd467de1f3d853`. This digest is for the uploaded ZIP, not the inner JSON subject. No attestation binds it.

## Governance and project state

- Canonical `Основной` remains `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Ruleset #26550182 remains ACTIVE: PR required; deletion/non-fast-forward prohibited; review-thread resolution required; configured approval count 0; no bypass actors; current-user bypass never.
- PRs #294–#298 remain OPEN/DRAFT/UNMERGED in latest read; no merge performed.
- Gemini controller absent on canonical; dispatch NOT RUN.
- No executor dispatch, secret reads, hosted D1 writes, Cloudflare writes/deployments or production changes.

## Metrics

- New source files: 2.
- New reusable workflow: 1; existing validation workflow modified: 1. A separate caller file was created then removed after the PR trigger limitation was observed.
- Dependencies added: 0.
- Attestation generation / independent verification: 0 (NOT RUN).
- Tests: 5/5 synthetic tests PASS; exact-head workflow and Pool Contract Validation PASS; artifact upload PASS.
- Dispatches / merges / deployments: 0.
- Actual engineering wall time: NOT RECORDED.
- Critical path: validate called-workflow identity and object proof on exact PR head → independent review/merge into canonical → update/pin callers to canonical trusted SHA → add signed subject and consumer verification → anti-replay ledger → dispatcher/safe-write integration.

## Next

PASS420 — independently adversarially review PASS419 workflow, add tests for event spoofing/fork/base mismatch, replay and object-graph edge cases; determine consumer-side attestation policy and digest binding. Do not enable signing until PASS419 is merged into canonical after review. Do not merge this PR without independent review and complete governance/CI checks.

## References

- GitHub job context (reusable workflow identity): https://docs.github.com/en/actions/reference/workflows-and-actions/contexts#job-context
- GitHub reusable workflows and immutable SHA references: https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows
- GitHub OIDC reusable workflow identity: https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-with-reusable-workflows
- GitHub OIDC claims: https://docs.github.com/en/actions/reference/security/oidc
- PASS418 report: https://github.com/VlDMlNSh/developer-cloud-pool/blob/docs/pass418-attestation-trust-boundary-2026-12-31/docs/reports/2026-12-31-pass418-attestation-trust-boundary.md
- Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
