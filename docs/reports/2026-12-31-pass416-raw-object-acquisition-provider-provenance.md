# PASS416 — raw object acquisition and provider provenance feasibility (2026-12-31)

## Status
- API capability investigation: SUCCEEDED (bounded, read-only).
- GitHub REST raw commit/tree acquisition: NOT VERIFIED / insufficient for PASS415 verifier input.
- GitHub Actions runner Git-object acquisition design: PLANNED; implementation and provenance NOT VERIFIED.
- Source code changes: 0. Tests: 0 (research-only pass).
- PRs #294–#297 remain OPEN/DRAFT/UNMERGED; formal reviews 0.
- Contour A NOT ACCEPTED; Contour B BLOCKED.

## Frozen scope and target
- PASS415 candidate under review: PR #297, branch `security/pass415-git-object-integrity-2026-12-31`, HEAD `12b66e3f993286538ee4fcd15df06257c82d85d7`.
- PASS413 provider producer: PR #296 HEAD `85b0678ed9afbcf86a1895773f0198b1b7211433`.
- Canonical branch `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Docs base: `c5d03eb5154418bf8f6328384fd4e9668834a8ef`.
- Scope: inspect available GitHub connector/API read surfaces and decide whether they deliver raw Git object bytes suitable for PASS415 hash verification. No code, workflow, provider dispatch, secrets, hosted D1, Cloudflare writes, deployment, merge or production mutation.

## Read-only evidence
- GitHub Git Commit API response for canonical commit `a831f4a76c66ef12474f8ab4a7ea899d751de4fd` exposed structured fields (tree SHA, parent SHAs, message, author/committer) and a `verification.payload` plus separate signature. It did not expose a documented complete raw commit-object byte buffer. A signed payload plus detached signature is not assumed to be byte-identical to the complete stored commit object (notably the `gpgsig` header and continuation encoding).
- GitHub Git Trees API response for root tree `da1ad9dc4f8bb049598af857a46eb885f5a71ce7` exposed a JSON list of path/mode/type/SHA/size entries and `truncated:false`. It did not expose raw binary Git tree serialization bytes. Therefore the PASS415 tree-object verifier cannot be safely fed by this JSON projection alone.
- The available connector's GitHub fetch surface accepts UTF-8 text and rejects oversized or non-UTF-8 responses; it is not a binary transport contract. The blob helper returns content, but this pass did not establish a lossless arbitrary-binary raw-object byte contract.
- The connector description states that requests run under the active connection's permissions, but the inspected responses do not provide a separately verifiable provider principal/attestation binding the response bytes to repository ID, immutable commit SHA, workflow identity and request parameters.
- PR #297 exact-head check remains SUCCESS at SHA `12b66e3f993286538ee4fcd15df06257c82d85d7`: run `53007516992`, job `164128812553`; 17/17 test files, 262/262 tests; npm check and pinned zizmor passed. This validates PASS415 verifier code, not a provider adapter.
- PRs #297/#296/#295/#294 are OPEN/DRAFT/UNMERGED; reviews returned 0 for each. Ruleset #26550182 is ACTIVE on canonical `Основной`, with PR required, deletion/non-fast-forward prohibited, review-thread resolution required, approvals configured 0, no bypass actors, current-user bypass never.
- Canonical `.github/workflows` listing does not contain `gemini-batch-dispatch-controller.yml`; Gemini dispatch NOT RUN.

## Reuse First and decision
- REUSE: Git's native object database and plumbing (`git fetch`, `git cat-file`) on an ephemeral GitHub-hosted runner are the leading candidate for obtaining exact commit/tree/blob object bytes without writing a custom Git pack parser.
- REUSE: existing PASS415 verifier and PASS413 bounded traversal logic; no dependency added.
- ADAPT (proposed, not implemented): a runner-side acquisition process pinned to an immutable commit SHA, reading raw object bodies through Git plumbing and feeding the existing verifier. It must compare requested object IDs/types, enforce bounds, validate complete traversal and emit a deterministic manifest.
- BUILD (still required): an authenticated provenance envelope binding repository numeric ID, immutable commit SHA, workflow file/ref/SHA, run ID/attempt, acquisition tool version, object inventory digest and verifier result. Consumer must independently verify this envelope before treating inventory as trusted.
- GitHub REST JSON projections are rejected as the raw commit/tree byte source for PASS415. Do not mark provenance VERIFIED merely because GitHub returned matching SHA labels or `truncated:false`.

## Security boundary
- Keep PASS413 `provenanceStatus=NOT_VERIFIED`, `dispatch=false`, `executionAuthorized=false`.
- No executor/dispatcher/file-write integration; no workflow dispatch; no agent dispatch; no secrets read; no provider credentials inspected; no hosted D1 or Cloudflare writes; no production changes; no merge.
- GitHub-hosted runner Git plumbing is a candidate acquisition substrate, not yet a trust root. Runner identity, workflow provenance, artifact authenticity, replay resistance, immutable SHA binding and consumer-side attestation verification remain unproven.

## Metrics
- Source changes: 0; tests run in this pass: 0; external/agent dispatches: 0; secrets accessed: 0; deployments/merges: 0.
- Actual engineering wall time: NOT RECORDED.
- Critical path: raw-object acquisition on ephemeral runner → authenticated provenance/attestation → independent consumer verification → PASS413 producer integration → safe write boundary → executor integration and runtime qualification.

## Next
PASS417 — prototype a read-only GitHub-hosted-runner raw-object acquisition proof using native Git plumbing, pinned to an immutable SHA, with bounded object enumeration and PASS415 verification. First inspect existing runner workflows and their permission/checkout contracts. Do not dispatch Gemini; do not integrate executors or grant execution authority until provenance and consumer verification are independently proven.

Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
