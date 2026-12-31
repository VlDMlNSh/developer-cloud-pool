# PASS414 — independent adversarial review of Git-tree symlink inventory

Date: 2026-12-31  
Contour: A — Cloud Development Pool only  
Status: bounded adversarial review SUCCEEDED; PR #296 remains OPEN/DRAFT/UNMERGED; independent external security qualification NOT VERIFIED; provenance NOT VERIFIED; Contour A NOT ACCEPTED; Contour B BLOCKED.

## Frozen review scope

- Review target: PR #296, branch `security/pass413-trusted-git-tree-symlink-inventory-2026-12-31`.
- Exact candidate HEAD re-read: `85b0678ed9afbcf86a1895773f0198b1b7211433`.
- PR base: PASS411 branch `security/pass411-task-contract-path-policy-2026-12-31`, SHA `d0c3b35213dbe9f889d63df79b8def6f13b67bd7`.
- Canonical default branch `Основной` HEAD: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Review was read-only. No source, test, workflow, provider, secret, database, deployment or production mutation was performed.
- Reuse First: no new component or dependency is required for this review. Existing Git object model, Web Crypto and injected provider boundary were inspected; no package change.

## Fresh GitHub state

- Repository: `VlDMlNSh/developer-cloud-pool`; default branch `Основной`.
- PR #296 is OPEN, DRAFT, UNMERGED; head SHA matches the review target; base SHA matches PASS411. GitHub reports mergeable=true / mergeable_state=clean. This is not a merge authorization.
- PR #296 formal reviews: 0. Review comments: 0. Conversation comments: 0.
- Exact-head check run [53003705563](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53003705563), job [164115998440](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53003705563/job/164115998440): COMPLETED / SUCCESS at exact HEAD.
- Check-run API reports 1 check, conclusion success. Combined commit status API separately reports `pending` with 0 status contexts; it is not a green combined status and is not conflated with the successful Actions check run.
- Ruleset #26550182 re-read ACTIVE on `refs/heads/Основной`: PR required, deletion and non-fast-forward prohibited, review-thread resolution required, configured approvals 0, no bypass actors, current-user bypass never.
- Issue #96 remains OPEN and its admission contract remains fail-closed. Issue #94 remains OPEN. Neither authorizes dispatch.
- Gemini controller `.github/workflows/gemini-batch-dispatch-controller.yml` is NOT FOUND on canonical `Основной`; Gemini dispatch NOT RUN.
- No executor dispatch, provider calls, secret reads, hosted D1 writes, Cloudflare writes/deployments, production changes or merges.

## Adversarial review findings

### F-414-01 — Git commit/tree object bodies are not cryptographically verified

Severity: CRITICAL for any trust decision based on this producer; known limitation independently reconfirmed.

The implementation checks that `getCommit(targetCommitSha)` returns a `sha` field equal to the requested commit SHA and that each `getTree(treeSha)` returns the requested SHA field. It does not reconstruct and hash the raw Git commit/tree serialization. An untrusted or compromised injected provider can therefore fabricate the object body while copying the expected `sha` label. The producer may then emit `complete: true` for a traversal that is not the tree committed by the pinned SHA.

Symlink blob bytes are stronger: the implementation decodes base64, checks byte count and recomputes the Git blob SHA-1 framing. That verifies each fetched symlink blob against its referenced blob SHA, but does not authenticate the commit/tree graph that selected those blobs.

Required remediation before trust qualification:
1. Use a trusted Git object database/client that verifies commit and tree objects against their raw Git serialization, or independently reconstruct canonical Git object bytes and verify every commit/tree SHA.
2. Verify root commit parent/tree metadata and every referenced tree/blob object at the exact immutable target SHA.
3. Bind provider identity, request provenance, object verification results and inventory digest into an authenticated attestation.
4. Require the consumer to verify the attestation and policy SHA before treating the inventory as trusted.
5. Keep the producer output non-authorizing until all verification passes.

### F-414-02 — `complete: true` is structural completeness, not trust

The returned PASS411-compatible inventory contains `targetSha`, `complete: true` and `paths`, while the outer result separately says `provenanceStatus: NOT_VERIFIED`. The PASS411 evaluator validates inventory shape and target-SHA equality; it does not authenticate the producer. A caller that passes only the inner inventory to the evaluator can receive a structural `ALLOW` even though provenance remains unverified.

This is documented in the producer/README trust boundary, but it is a consumer integration hazard. Do not treat evaluator `ALLOW`, inventory `complete`, or a manifest digest as execution authorization. The future caller must require independently verified provenance and exact policy/target binding before any write boundary.

### F-414-03 — SHA-1 object-format scope is fixed, not negotiated

The module accepts only 40-character lowercase hexadecimal object IDs and recomputes symlink blobs with SHA-1. This is compatible with the current repository's SHA-1 object IDs. It does not support Git's SHA-256 object format. Current behavior is fail-closed for 64-character IDs, which is safe, but the v1 contract must explicitly identify itself as SHA-1-only rather than implying generic Git object-format support.

### F-414-04 — Traversal behavior is bounded; some edge cases lack direct tests

Code inspection confirms:
- Non-recursive tree retrieval and explicit `truncated === false` requirement.
- Per-path tree occurrence accounting (up to 10,000), total entry bound (100,000), depth bound (128), symlink count bound (4,096), symlink blob size bound (4,096 bytes).
- An ancestry set detects cycles; a SHA-keyed cache reuses tree response objects while paths are materialized separately.
- Duplicate materialized paths fail closed.
- Entry mode/type pairs are restricted to tree/blob/symlink/submodule combinations.
- Symlink path names are restricted to PASS411's ASCII policy alphabet; unsupported names fail rather than being silently omitted.
- Base64 is decoded before content hash verification; malformed encodings fail, and decoded bytes must match declared size and Git blob SHA.
- Symlink records are sorted before manifest serialization; manifest and nested records are frozen.

Coverage gaps: shared-subtree aliases (same tree SHA mounted at different prefixes), exact depth/entry/occurrence/symlink/blob-size boundaries, and a deliberately forged tree response with a copied expected SHA label are not directly tested. These are recommended additions to a later bounded implementation/test pass. No code defect was demonstrated in these reviewed paths; the missing raw-object verification remains the decisive trust blocker.

## Disposition

- PASS414 bounded review: SUCCEEDED.
- Source changes: none.
- Tests executed in this pass: none; review used GitHub source/test readback and exact-head CI evidence. The historical exact-head CI is still current for the unchanged HEAD.
- Exact-head CI: VERIFIED by GitHub check-run evidence; combined commit status remains PENDING/empty.
- Provider provenance / raw commit-tree integrity: NOT VERIFIED.
- Executor integration: prohibited until F-414-01 and F-414-02 are resolved with independently verifiable evidence.
- PR #296: keep OPEN/DRAFT/UNMERGED; no merge.
- Gemini controller absent; dispatch NOT RUN.
- Actual engineering wall time: NOT RECORDED. No estimate asserted.

## Critical path / next step

PASS415 — define and implement a SHA-1 Git object verification boundary for commit/tree objects (or a trusted Git object-database adapter), add adversarial tests for provider body forgery, shared-subtree aliases and traversal bounds, then run exact-head CI. Keep executor integration and execution authorization disabled until independent attestation verification is in place.

Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
