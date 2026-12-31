# PASS410 — JSON numeric lexeme scanner correction

Date: 2026-12-31  
Contour: A — Cloud Development Pool  
Status: **Code correction SUCCEEDED; exact-head D1 CI VERIFIED; PR remains OPEN/DRAFT/UNMERGED pending independent review.** PASS409 F-409-02 remains a pre-integration blocker. Contour A is NOT ACCEPTED; Contour B is BLOCKED.

## Frozen target and scope

- Canonical Cloud Pool default branch: `Основной` @ `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Parent Task Contract seal PR #292: `e46cea9cfd84bc49445bde5bcb38cb40f1adb902`.
- PASS410 branch: `security/pass410-task-contract-json-number-lexemes-2026-12-31`.
- Candidate PR #294 final HEAD: `b7e5c98a7d703deb7a94bfe73106dda1e32465ec`, base PR #292.
- Only two files changed: `proofs/d1-ledger/src/owner-next-envelope.mjs` and `proofs/d1-ledger/test/task-contract-seal.test.ts`.
- No schema, path-policy, workflow, controller, dispatcher, provider, permission, secret, hosted D1, deployment or production change.

## Finding and correction

PASS409 F-409-01 identified an over-escaped decimal-point expression in the shared duplicate-key JSON scanner. The scanner matched the integer prefix of valid numeric tokens such as `1.0` and `1800.0`, then rejected the remaining `.0` as trailing input, although JavaScript JSON.parse converts these spellings to schema-valid integers.

PASS410 corrected the numeric-token pattern to consume a JSON decimal fraction as part of the same token.

Regression tests now prove:

- `schemaVersion: 1.0` and `maxRunDurationSeconds: 1800.0` pass the scanner, parse to valid integer values and seal successfully.
- `maxRunDurationSeconds: 1800.5` is accepted as valid JSON syntax but rejected at the Task Contract schema layer with `TASK_CONTRACT_SCHEMA_INVALID`, not a malformed-JSON error.

Reuse First: retained the existing duplicate-key scanner and JSON.parse path. No new parser, library or package dependency was introduced.

## Exact-head verification

- GitHub Actions run [52978154838](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52978154838) checked out exact HEAD `b7e5c98a7d703deb7a94bfe73106dda1e32465ec`: **COMPLETED / SUCCESS**.
- Vitest: **14/14 test files, 202/202 tests passed**.
- Canonical seal suite: **12/12 tests passed**.
- `npm run check`: SUCCESS.
- Pinned zizmor v1.33.1: no findings.
- Deterministic Pages staging-package validation: SUCCESS.
- Preview artifact build/upload steps were SKIPPED on push; no deployment took place.

## PR and governance state

- PR #294: OPEN / DRAFT / UNMERGED, final HEAD `b7e5c98a7d703deb7a94bfe73106dda1e32465ec`, base PR #292, 2 files, 24 additions / 1 deletion, formal reviews 0.
- PR #292: OPEN / DRAFT / UNMERGED @ `e46cea9cfd84bc49445bde5bcb38cb40f1adb902`, base PR #291, formal reviews 0.
- PR #291: OPEN / DRAFT / UNMERGED @ `bc2c97f7bc3bde38cf1eadb3ededdf895e22327a`, formal reviews 0.
- PR #293 was created from a stale Context Window snapshot as a duplicate canonicalization/digest implementation. It was closed WITHOUT MERGE after the newer PASS409 context and existing PR #292 implementation were discovered. Its separate run 52977564686 succeeded on its own unused candidate SHA; that evidence does not qualify PR #292 or #294.
- Canonical branch `Основной` remains `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Ruleset #26550182 remains ACTIVE: PR required; deletion/non-fast-forward prohibited; review-thread resolution required; no bypass; current-user bypass never.
- Issues #94/#96 remain the owner control/design surfaces with the five-profile role direction; dispatch is not enabled. The Gemini batch controller file remains NOT FOUND on canonical default branch.

## Remaining blocker and execution boundary

PASS409 F-409-02 remains unresolved: allowed/denied path patterns are validated structurally only. Glob grammar, matching, normalization, overlap behavior and deny-overrides precedence are not yet normative. No executor may consume these path scopes until a separately bounded path-policy contract and adversarial tests close this gap.

- Gemini CLI / Claude Code / Aider / OpenHands / Goose: NOT RUN.
- Controller/child run IDs: none.
- Provider calls: 0.
- Secret values read: 0.
- Hosted D1 operations: 0.
- Cloudflare writes/deployments: 0.
- Production mutations: 0.
- Merges: 0.
- Cloudflare identity remains on profile `user:9ca093e37f1ded64fa12e38f61b9cf8e`; only account `c3bdc38d5b8dd4a3525add3674f4536a` is visible; intended Pages owner account `236595d3-f486-4aff-b485-f1c06dad2ea2` remains unavailable.
- Actual engineering wall time: NOT RECORDED.

## Verdict and next step

- PASS410 implementation: SUCCEEDED.
- PASS410 exact-head CI: VERIFIED.
- PR #294 independent review: NOT VERIFIED.
- PR #291 path-scope semantics: BLOCKED pending PASS409 F-409-02 resolution.
- Live dispatch / agents: NOT RUN.
- Contour A: NOT ACCEPTED.
- Contour B: BLOCKED.

Next bounded pass: define a deterministic repository-relative path-pattern contract with a fixed grammar, normalization and deny-overrides semantics; validate it with adversarial overlap/traversal/symlink tests without wiring dispatch or authorizing executor writes.

Canonical MediaHub OS map (separate project/control plane): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
