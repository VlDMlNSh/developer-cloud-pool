# PASS413 — bounded Git-tree symlink inventory producer

Date: 2026-12-31  
Contour: A — Cloud Development Pool  
Status: implementation SUCCEEDED; exact-head Actions CI VERIFIED; PR #296 OPEN/DRAFT/UNMERGED; independent review NOT VERIFIED; provenance NOT VERIFIED; Contour A NOT ACCEPTED; Contour B BLOCKED.

## Frozen scope

- Base/target: PASS411 PR #295 candidate `d0c3b35213dbe9f889d63df79b8def6f13b67bd7`.
- Work branch: `security/pass413-trusted-git-tree-symlink-inventory-2026-12-31`.
- Resulting HEAD: `85b0678ed9afbcf86a1895773f0198b1b7211433`.
- PR #296: https://github.com/VlDMlNSh/developer-cloud-pool/pull/296
- Scope: read-only Git object traversal helper, synthetic adversarial tests, syntax-check coverage and documentation.
- No dispatcher, worker, executor, file-write path, workflow dispatch, provider execution, secrets, hosted D1, Cloudflare write/deploy or production mutation.

## Implementation

Added `proofs/d1-ledger/src/git-tree-symlink-inventory.mjs`.

The exported `buildGitTreeSymlinkInventory` accepts injected read-only `getCommit`, `getTree` and `getBlob` functions. It:

1. Pins and validates the requested immutable commit SHA and verifies the returned commit/tree identifiers.
2. Traverses Git trees non-recursively, checking every returned tree SHA and requiring explicit `truncated === false`.
3. Enforces limits: 10,000 tree occurrences, 100,000 entries, depth 128, 4,096 symlinks, and 4,096 bytes per symlink blob.
4. Validates tree entry names, SHA values, and Git mode/type combinations; rejects duplicate materialized paths and tree cycles.
5. Detects symlinks only by Git mode `120000`; fetches each referenced blob, verifies the API object SHA/size, decodes its base64 bytes and recomputes the Git blob SHA-1 over the canonical `blob <size>\0<bytes>` object framing.
6. Rejects symlink paths that cannot be represented by PASS411's ASCII path grammar rather than silently omitting them.
7. Emits the PASS411-compatible inventory `{ targetSha, complete, paths }`, plus a deterministic sorted manifest and SHA-256 digest.

The package `check` script now syntax-checks the new module. Added `git-tree-symlink-inventory.test.ts` with synthetic fixtures for valid traversal, deterministic digest independent of entry ordering, commit/tree/blob mismatches, Git blob content-hash mismatch, immutable manifest, truncated/unverified trees, malformed mode/type, duplicate paths, unsupported symlink paths and tree cycles.

## Trust and security boundary

- `provenanceStatus` is always `NOT_VERIFIED`. A digest is integrity metadata, not an authenticated attestation.
- `dispatch` and `executionAuthorized` remain false.
- The module is not integrated into Task Contract admission, Dispatcher, worker, executor or a real file-write boundary.
- The object-provider adapter itself is not implemented or qualified. The synthetic tests do not prove a live GitHub API adapter, authenticated identity, complete source provenance or protection against a compromised provider.
- The producer deliberately fails closed on unknown/truncated/malformed tree responses and bound exhaustion.
- The GitHub API run does not authenticate a caller's identity or create a signed inventory artifact. Independent attestation verification remains a separate required gate.

## Reuse First

REUSE Git object model and GitHub Git Trees/Blobs APIs through an injected provider interface. No new runtime dependency was added. This keeps the traversal testable and avoids embedding network credentials or transport authority into the evaluator.

## Verification

- Exact final candidate SHA: `85b0678ed9afbcf86a1895773f0198b1b7211433`. Earlier candidate `adad5027de45ea2b7fc6546c296a2a074507d05e` failed 3 new-suite tests because the synthetic base blob fixture declared the wrong byte length; the fixture was corrected and the final exact-head run below passed.
- GitHub Actions run [53003705563](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53003705563): COMPLETED / SUCCESS; run head SHA matches final candidate.
- Job [164115998440](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53003705563/job/164115998440): COMPLETED / SUCCESS; exact SHA matches.
- Workflow steps verified successful: pinned zizmor workflow audit, pinned Node setup, exact lockfile dependency install, inert Worker check, fresh local D1 migration and authority tests, deterministic Pages staging-package validation.
- Preview artifact build/upload steps SKIPPED; no deployment.
- Vitest: 16/16 test files and 251/251 tests passed. `npm run check` passed. Package checks completed successfully within the workflow.
- PR #296 is OPEN/DRAFT/UNMERGED, base PASS411 branch at `d0c3b35213dbe9f889d63df79b8def6f13b67bd7`, head exact `85b0678ed9afbcf86a1895773f0198b1b7211433`; mergeable=true after CI; formal reviews 0.
- Ruleset #26550182 re-read ACTIVE on canonical `Основной`: PR required, deletion/non-fast-forward blocked, review-thread resolution required, configured approvals 0, no bypass actors, current-user bypass never.
- GitHub combined commit-status endpoint reports `pending` with zero status contexts; this is separate from the successful Actions check run and is not represented as a green combined status.
- Gemini controller `.github/workflows/gemini-batch-dispatch-controller.yml` was not found on canonical `Основной`; Gemini dispatch NOT RUN. No executor integration, provenance attestation, agent dispatch, secrets access, provider calls, hosted D1, Cloudflare writes/deployments, production changes or merges.

## Metrics and remaining risks

- Actual engineering wall time: NOT RECORDED.
- Estimate: NOT PROVIDED; no reliable timer evidence.
- Changed files: 4; 505 additions / 1 deletion.
- CI initially exposed a synthetic fixture size mismatch (run 53003622574; 3 new-suite failures); the fixture was corrected and the final exact-head run passed 251/251. No remaining test failures; external-provider authenticity remains an open security requirement.
- Critical path: authenticated provenance and trusted object-provider implementation → independent verifier → safe caller integration → end-to-end execution boundary.
- Risk: a correctly hashed manifest can still be supplied by an untrusted or compromised producer; consumers must not treat `complete: true` or digest presence as trust.

## Next step

PASS414 — independent adversarial review of PR #296, including bounded traversal semantics, symlink blob validation, provider contract, tree cycles/shared subtree behavior, Git object mode handling, Unicode/byte-path assumptions, and whether the output can be safely consumed only after external provenance verification. No executor integration or dispatch until that review and provenance contract are complete.

MediaHub OS canonical map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
