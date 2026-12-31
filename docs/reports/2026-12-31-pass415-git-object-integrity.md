# PASS415 — raw Git commit/tree object integrity primitive

Date: 2026-12-31  
Contour: A — Cloud Development Pool only  
Status: bounded verifier primitive SUCCEEDED; exact-head CI VERIFIED; provider integration/provenance NOT VERIFIED; PR #297 OPEN/DRAFT/UNMERGED; Contour A NOT ACCEPTED; Contour B BLOCKED.

## Frozen scope

- Base: PASS413 PR #296 exact HEAD `85b0678ed9afbcf86a1895773f0198b1b7211433`.
- Branch: `security/pass415-git-object-integrity-2026-12-31`.
- Final candidate HEAD: `12b66e3f993286538ee4fcd15df06257c82d85d7`.
- PR #297: https://github.com/VlDMlNSh/developer-cloud-pool/pull/297
- Scope: pure SHA-1 verification of raw Git commit/tree bodies, commit root-tree extraction, raw binary tree/API projection equality, bounded adversarial tests, syntax check and documentation.
- No live provider adapter, producer integration, authenticated attestation, executor/write integration, dispatch, secrets, hosted D1, Cloudflare writes/deployments, production changes or merges.
- Reuse First: existing Web Crypto SHA-1 and built-in Uint8Array/TextEncoder/TextDecoder; no new dependencies.

## Implementation

Added `proofs/d1-ledger/src/git-object-integrity.mjs`:
- Recomputes Git object IDs over canonical `<type> <size>\0<body>` framing for raw commit and tree payloads.
- Commit verification extracts exactly one root `tree` header from hash-verified header bytes. It decodes only the ASCII tree header, not all metadata/message bytes.
- Tree verification parses binary tree serialization: mode, space, raw UTF-8 name bytes, NUL, and 20-byte object ID.
- Maps canonical Git tree modes to GitHub API modes/types and requires exact ordered entry-by-entry equality with the decoded API projection.
- Defaults: commit body <= 1 MiB, tree body <= 8 MiB, <= 100,000 tree entries.
- Rejects forged bodies with copied expected SHA labels, malformed object serialization, unsupported modes/IDs, API projection substitution/reordering/count mismatches and bound violations.

Added `proofs/d1-ledger/test/git-object-integrity.test.ts`; updated `npm run check` and README.

## Verification

Final exact-head GitHub Actions run:
- Run [53007516992](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53007516992)
- Job [164128812553](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53007516992/job/164128812553)
- Exact tested HEAD: `12b66e3f993286538ee4fcd15df06257c82d85d7`
- COMPLETED / SUCCESS.
- Vitest: 17/17 test files, 262/262 tests.
- `npm run check`: SUCCESS.
- Pinned zizmor v1.33.1: no findings.
- Deterministic Pages staging-package validation: SUCCESS.
- Preview artifact build/upload: SKIPPED (push event); deployment NOT RUN.

Failure history retained:
- Initial candidate run [53007063048](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53007063048) failed 1 new test (261/262) because the synthetic non-UTF8 commit fixture encoded literal backslash-n bytes instead of LF delimiters.
- Corrected fixture and parser boundary handling; final exact-head run above passed 262/262.
- Intermediate runs were cancelled by concurrency or superseded; no failures are concealed.

## GitHub state and governance

- Canonical `Основной` HEAD: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- PR #297: OPEN / DRAFT / UNMERGED; head `12b66e3f993286538ee4fcd15df06257c82d85d7`; base PASS413 `85b0678ed9afbcf86a1895773f0198b1b7211433`; 4 files, +371/-1; formal reviews 0; mergeable=true. No merge.
- PR #296 remains OPEN / DRAFT / UNMERGED; PASS413 provider trust gap remains unresolved.
- Ruleset #26550182 ACTIVE on canonical `refs/heads/Основной`: PR required, deletion/non-fast-forward prohibited, review-thread resolution required, configured approvals 0, no bypass actors, current-user bypass never.
- Combined commit status endpoint remains PENDING with 0 contexts; this is reported separately from the successful Actions check run.
- Gemini controller `.github/workflows/gemini-batch-dispatch-controller.yml` NOT FOUND on canonical; dispatch NOT RUN.
- No executor dispatch, provider calls, secret reads, hosted D1 writes, Cloudflare writes/deployments, production mutations or merges.

## Trust boundary — do not overclaim

This is a reusable verification primitive only. PASS413 producer still does not call it. No trusted raw-object provider adapter exists; no provider identity/authenticated API response, provenance attestation, attestation verification, consumer integration, or safe executor write boundary is implemented. A caller must obtain raw bytes from a trusted source, pin all objects to the same immutable commit, invoke these verifiers for every commit/tree object, verify symlink blobs, then independently authenticate provenance/attestation and bind policy SHA. Until then PASS413 inventory remains `provenanceStatus=NOT_VERIFIED`; no executor integration or execution authorization.

The implementation is SHA-1 / 40-hex only. Git SHA-256 object format is unsupported and fails closed.

## Metrics and next step

- Source/test/docs files changed in PR: 4; dependencies added: 0.
- Final tests: 262/262; syntax check: SUCCESS; security audit: SUCCESS.
- First candidate defect: 1 failing test, corrected before final verification.
- Provider calls: 0; dispatches: 0; secret values read: 0; hosted D1 writes: 0; deployments: 0; production mutations: 0; merges: 0.
- Actual engineering wall time: NOT RECORDED.
- Next: PASS416 — implement a read-only raw-object acquisition adapter with immutable commit/tree/blob pinning and verify each response using this primitive; add provider identity/provenance contract and integration tests. Keep producer output non-authorizing until attestation verification is independently implemented.

Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
