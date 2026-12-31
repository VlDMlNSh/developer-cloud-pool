# PASS411 — bounded Task Contract repository path policy

Date: 2026-12-31  
Contour: A — Cloud Development Pool  
Status: **Path-policy implementation SUCCEEDED; exact-head CI VERIFIED; independent review NOT VERIFIED; PR #295 OPEN/DRAFT/UNMERGED.** Contour A remains NOT ACCEPTED; Contour B remains BLOCKED.

## Frozen target and scope

- Canonical Cloud Pool branch `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Parent PR #294 / PASS410 HEAD: `b7e5c98a7d703deb7a94bfe73106dda1e32465ec`.
- PASS411 branch: `security/pass411-task-contract-path-policy-2026-12-31`.
- PR #295: https://github.com/VlDMlNSh/developer-cloud-pool/pull/295
- Candidate HEAD: `d0c3b35213dbe9f889d63df79b8def6f13b67bd7`; base exactly PASS410 HEAD above.
- Four files changed: new pure evaluator, new tests, `package.json` syntax-check addition, D1 README documentation. 532 additions / 1 deletion.
- No Task Contract schema wiring, workflow, controller, dispatcher, provider, worker, secret, permission, hosted D1, Cloudflare write, deployment or production change.

## Reuse First

`picomatch` 4.0.7 is present under MIT in the lockfile only as a transitive dependency of the test toolchain, not as a declared runtime dependency. Its broad glob semantics exceed this v1 contract. PASS411 uses a small bounded matcher and adds no dependency.

## Normative path-policy v1

- Candidate paths must already be canonical repository-relative POSIX paths. Absolute/tilde/drive-prefixed paths, backslashes, empty/trailing segments, `.`/`..`, control characters, unsupported characters, excessive length and excessive depth are rejected; the evaluator never repairs a path.
- Glob grammar: literal ASCII segment characters; `*` matches zero or more characters within exactly one segment; `**` matches zero or more complete path segments and is permitted only as a complete segment. Matching is case-sensitive. Single-star matches dotfiles.
- `?`, character classes, braces, escapes, extglobs, partial `**` and adjacent globstar segments are rejected.
- At least one allow pattern must match. Any deny match overrides all allow matches, including broad/narrow overlaps.
- Symlink inventory is mandatory, bounded, marked complete and pinned to the same target SHA. A candidate equal to or beneath an inventoried symlink path is denied. A mismatched or incomplete inventory returns NOT_VERIFIED.
- Every result explicitly returns `dispatch: false` and `executionAuthorized: false`.

## Trust boundary and residual issue

The evaluator checks inventory shape and target-SHA equality only. It cannot authenticate the inventory producer or prove the tree walk was exhaustive. A future caller must derive the inventory from a trusted complete Git-tree inspection pinned to the same immutable target SHA and independently verify provenance. The evaluator is not integrated into a worker, dispatcher or file-write path, and it does not itself establish runtime filesystem symlink safety. Thus this pass resolves the grammar/precedence specification in a pure helper but does not authorize executor path writes.

## Tests and CI evidence

Exact-head push run: [52979715597](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52979715597)  
- Run head SHA exactly `d0c3b35213dbe9f889d63df79b8def6f13b67bd7`; completed SUCCESS.
- Job `Clean-base Workers-runtime D1 migration tests`: SUCCESS.
- Vitest: 15/15 test files, 238/238 tests passed. New path-policy suite: 36/36 tests passed.
- `npm run check`: SUCCESS, including `node --check src/task-contract-path-policy.mjs`.
- Pinned zizmor: “No findings to report.”
- Deterministic Pages preview deployment staging-package validation: SUCCESS.
- Preview artifact build/upload steps skipped on push; no deployment.
- Pull-request event run was not yet present when checked. No formal reviews submitted (0).

## Governance and global state

- Ruleset #26550182 remains active on canonical `Основной`; PR required, deletion/non-fast-forward prevented, review-thread resolution required, no bypass.
- PR #291/#292/#294/#295 remain OPEN/DRAFT/UNMERGED; formal reviews 0. PR #293 remains CLOSED/UNMERGED and is not reused.
- Issues #94/#96 remain OPEN; five-profile addendum remains present.
- Cloudflare identity mismatch remains unresolved: connector profile `user:9ca093e37f1ded64fa12e38f61b9cf8e`; visible account `c3bdc38d5b8dd4a3525add3674f4536a`; intended Pages owner `236595d3-f486-4aff-b485-f1c06dad2ea2` unavailable.
- Gemini controller remains NOT FOUND on canonical. Agent dispatch and provider calls: NOT RUN.
- Provider calls 0; secret values read 0; hosted D1 operations 0; Cloudflare writes/deployments 0; production mutations 0; merges 0.
- Actual engineering wall time: NOT RECORDED. No unsupported estimate is reported.

## Verdict and next step

- PASS411 implementation: SUCCEEDED.
- PASS411 exact-head CI: VERIFIED.
- Independent review: NOT VERIFIED.
- PR #295: OPEN/DRAFT/UNMERGED.
- Executor integration and trusted symlink inventory provenance: NOT VERIFIED / NOT RUN.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

Next bounded step: independent adversarial review of PR #295 and then a separately scoped trusted Git-tree symlink inventory/provenance design. Do not wire path authorization into dispatch or executor writes until both are independently reviewed and all Issue #96 gates are evidenced.

Canonical MediaHub OS map (separate project/control plane): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
