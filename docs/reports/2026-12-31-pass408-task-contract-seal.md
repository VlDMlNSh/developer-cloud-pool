# PASS408 — canonical Task Contract seal and exact-head verification

Date: 2026-12-31  
Contour: A — Cloud Development Pool  
Status: **SUCCEEDED** for the isolated seal implementation and exact-head CI. Independent review, merge, live dispatch and Contour A acceptance remain **NOT VERIFIED / NOT ACCEPTED**.

## Frozen target and scope

- Canonical default branch: Основной @ a831f4a76c66ef12474f8ab4a7ea899d751de4fd.
- Parent Task Contract validator: PR #291 @ bc2c97f7bc3bde38cf1eadb3ededdf895e22327a.
- PASS408 branch: security/pass408-task-contract-seal-2026-12-31.
- Final PASS408 HEAD: e46cea9cfd84bc49445bde5bcb38cb40f1adb902.
- PR #292: https://github.com/VlDMlNSh/developer-cloud-pool/pull/292
- Scope: deterministic canonical representation and integrity digest for the already validated Development Task Contract, plus adversarial no-secret tests.
- Explicit non-goals: dispatcher integration, provider execution, credential inspection, hosted D1, deployment, merge, production mutation, Contour B.

## Reuse First

Reused:
- Existing pure Task Contract validator in task-contract.mjs.
- Existing duplicate-key JSON scanner in owner-next-envelope.mjs, now exported for reuse.
- Existing Web Crypto SHA-256 runtime.
- Existing Vitest / Workers-runtime proof harness and pinned dependencies.

No new package, dependency, service, workflow, migration or provider was added.

## Implementation

- Added task-contract-seal.mjs.
- Raw JSON is limited to 64 KiB by UTF-8 byte length before parsing.
- Duplicate JSON keys are rejected, including escaped spellings that decode to the same key.
- Malformed JSON and unknown Task Contract properties are rejected.
- Canonical serialization recursively sorts object keys, preserves array order, uses JSON.stringify-compatible scalar encoding, rejects non-finite numbers and unpaired Unicode surrogates, and normalizes insignificant whitespace.
- SHA-256 uses the domain separator cloud-pool.development-task-contract/v1 followed by a NUL delimiter and canonical UTF-8 JSON.
- Verification rejects malformed digest values and any changed contract content.
- The duplicate-key scanner whitespace handling was corrected to accept exactly JSON whitespace: space, horizontal tab, carriage return and line feed. A regression test proves pretty-printed JSON is accepted and yields the same digest as compact JSON.
- The seal digest is deliberately an unkeyed integrity checksum. It does not authenticate the owner, prove a provider account/quota, attest a worker, authorize execution or enable dispatch.
- The module is included in npm run check. README documents the proof boundary.

## Adversarial tests

New tests cover:
1. Key-order-independent canonical JSON and digest.
2. Insignificant-whitespace-independent digest.
3. Successful verification of unchanged content.
4. Rejection of changed content.
5. Malformed JSON.
6. Duplicate keys, including escaped duplicate spellings.
7. Unknown properties.
8. The 64 KiB UTF-8 input limit.
9. Unpaired Unicode surrogate rejection.
10. Malformed/non-SHA-256 digest values.

## Exact-head CI evidence

- Initial run 52972465641 on SHA 51314fde54f4a8bc5fa7ecfdb0896042ede897b7 failed because a synchronous guard test used an async Promise assertion. Corrected the test; no product-code change was needed for that failure.
- Run 52972594357 on SHA 84ece5edea09c13407810f59b28ecd3e76484d30 passed 199/199 tests.
- Adding explicit whitespace-normalization coverage exposed a real defect in the reused duplicate-key scanner: its whitespace regex matched escaped character spellings rather than JSON whitespace. Run 52972831533 failed at 199/200 tests, isolating the defect.
- Corrected the scanner and re-ran the exact final candidate.
- Final run 52972927275: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52972927275
  - Exact tested HEAD: e46cea9cfd84bc49445bde5bcb38cb40f1adb902.
  - Event: push on the PASS408 security branch.
  - Conclusion: SUCCESS.
  - Test files: 14/14 passed.
  - Tests: 200/200 passed.
  - npm run check: SUCCESS.
  - Pinned zizmor v1.33.1: SUCCESS, no findings.
  - Deterministic Pages staging-package validation: SUCCESS.
  - Preview artifact build/upload: SKIPPED because this was a push event.
  - Deployment: NOT RUN.

## PR and governance

- PR #292 is OPEN / DRAFT / UNMERGED, base PR #291 branch, exact head e46cea9cfd84bc49445bde5bcb38cb40f1adb902.
- PR #292: 5 changed files, 334 additions, 3 deletions; formal reviews: 0.
- Parent PR #291 remains OPEN / DRAFT / UNMERGED; formal reviews: 0. Earlier PRs in the stack also remain subject to normal review/reconciliation.
- Ruleset #26550182 remains active on refs/heads/Основной. PR required; deletion and non-fast-forward prohibited; review-thread resolution required; no bypass actors. Configured required-approval count is 0, but the project's independent review requirement remains unsatisfied.
- Issue #96 remains OPEN and fail-closed. No controller dispatch was attempted.

## Safety ledger

- Gemini CLI: NOT RUN.
- Claude Code: NOT RUN.
- Aider: NOT RUN.
- OpenHands: NOT RUN.
- Goose: NOT RUN.
- Agent/controller run IDs: none; approved dispatch path not qualified.
- Provider calls: 0.
- Secret values read: 0.
- Hosted D1 operations: 0.
- Cloudflare writes/deployments: 0.
- Production mutations: 0.
- Merges: 0.
- New dependencies/migrations/workflows: 0.
- Actual engineering wall time: NOT RECORDED.

## External blocker and acceptance

Cloudflare account identity remains mismatched: the current connector exposes account c3bdc38d5b8dd4a3525add3674f4536a, while the recorded existing Pages project owner account is 236595d3-f486-4aff-b485-f1c06dad2ea2. Pages project inspection and deployment remain BLOCKED. No substitute account was used.

Contour A remains NOT ACCEPTED. Contour B remains BLOCKED.

## Next bounded step

Perform an independent read-only review of PR #291/#292, specifically:
- Task Contract schema semantics and path-scope allow/deny precedence.
- Canonicalization rules, number/string edge cases and duplicate-key scanner.
- Digest versioning and its explicit non-authorization boundary.
- Parent-stack ordering, exact-head CI and formal governance.

Keep all dispatch paths disabled. Do not integrate the seal into Issue #96 admission until independent review and every admission, provenance, lease/fencing, quota, security, UI, routing and acceptance gate is evidenced.
