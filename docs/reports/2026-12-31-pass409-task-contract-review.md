# PASS409 — Task Contract and canonical-seal review

Date: 2026-12-31  
Contour: A — Cloud Development Pool  
Status: **REVIEW SUCCEEDED WITH FINDINGS**. PR #292 is not ready for approval until F-409-01 is corrected. PR #291 path-scope semantics remain a pre-integration blocker. Independent external audit, agent dispatch, merge and Contour A acceptance remain **NOT RUN / NOT ACCEPTED**.

## Frozen review target

- Canonical default branch: Основной @ a831f4a76c66ef12474f8ab4a7ea899d751de4fd.
- PR #291 Task Contract validator: bc2c97f7bc3bde38cf1eadb3ededdf895e22327a.
- PR #292 Task Contract seal: e46cea9cfd84bc49445bde5bcb38cb40f1adb902.
- Documentation branch before PASS409: d59f30e3a1b4d7177bd63152d1ce42b124b01a7e.
- Review scope: schema constraints, path-scope semantics, duplicate-key parser, canonical JSON behavior, digest version/domain separation, exact-head CI and stack governance.
- No source, workflow, secret, account, provider, database or production changes were made in this pass.

## Finding F-409-01 — duplicate-key scanner rejects valid JSON integer spellings

**Severity:** correctness / merge blocker for PR #292.

The Task Contract seal calls the exported duplicate-key scanner in proofs/d1-ledger/src/owner-next-envelope.mjs before JSON.parse. Its numeric-token regex on line 98 contains an over-escaped decimal-point expression. A valid numeric token such as 1.0 is consumed only as 1, leaving .0 as trailing input; the scanner then returns INVALID_JSON.

This rejects valid Task Contract JSON that the downstream JavaScript parser and schema validator accept. For example, JSON.parse('{"schemaVersion":1.0,"maxRunDurationSeconds":1800.0}') returns numeric values 1 and 1800. The current schema checks schemaVersion === 1 and Number.isSafeInteger(1800), so both values are valid after parsing. The scanner rejects the source before those checks run.

### Reproduction

A Node.js reproduction against the exact regex from the reviewed source returned:

- token: 1.0
- matched prefix: 1
- unconsumed suffix: .0
- JSON.parse schemaVersion: 1
- JSON.parse maxRunDurationSeconds: 1800
- schemaVersion equality check: true
- safe-integer check: true

The regression suite covers integers, malformed input, duplicate keys and whitespace, but does not cover valid decimal lexical forms that evaluate to schema-valid integers.

### Required correction

- Correct the decimal-point escape in the JSON number token regex so a JSON decimal fraction is consumed as one token.
- Add a seal test using schemaVersion: 1.0 and at least one integer budget represented with a .0 fractional part.
- Add a control case with a non-integral value in an integer-constrained field and assert that it reaches schema validation and is rejected as a schema error, not as malformed JSON.
- Run the full D1 suite and npm run check on the new exact head.

This finding is a parser correctness defect. No evidence indicates an authentication bypass or dispatch authorization issue. Dispatch remains disabled.

## Finding F-409-02 — allow/deny path-pattern semantics are underspecified

**Severity:** pre-integration security/design blocker; not an active runtime vulnerability while the validator remains unconsumed.

PR #291 validates allowedPaths and deniedPaths as bounded relative path-pattern strings. It rejects an exact string present in both arrays, but it does not define or evaluate glob intersections, path normalization, or precedence when a path matches both an allow and a deny pattern. No path matcher is implemented in this validator.

Consequently, a future consumer could interpret the same immutable Task Contract differently. The orchestration specification requires bounded path scope for write-capable tasks, but the reviewed material does not define a normative matcher or deny-overrides rule.

### Required contract before executor integration

- Specify a fixed glob grammar and whether matching is case-sensitive.
- Normalize candidate paths as repository-relative POSIX paths and reject absolute paths, traversal, empty segments and symlink escapes.
- Require at least one allowed-pattern match.
- Make denied-pattern matches take precedence over every allowed-pattern match.
- Reject unsupported/ambiguous patterns and test overlapping patterns, including an allow parent with a denied child.
- Keep the path-policy evaluator separate from the structural Task Contract validator until its semantics and adversarial tests are approved.

This gap does not authorize or enable any operation today. The Task Contract validator and seal remain pure, non-dispatching proofs.

## Canonicalization and digest review

- Recursive object-key ordering is deterministic for the current JavaScript implementation; array order is preserved.
- JSON.stringify-compatible scalar serialization is paired with an explicit unpaired-surrogate rejection.
- The seal uses a versioned domain separator and SHA-256 over canonical UTF-8 bytes.
- The digest is an unkeyed integrity checksum only. It is not a signature, owner authentication, provider/account attestation, quota proof, worker identity, execution authorization or dispatch permission.
- The 64 KiB raw UTF-8 input limit is applied before parsing.
- Duplicate-key decoding compares decoded property names, including escaped-equivalent names.
- The decimal-number defect above means the implementation does not yet accept all valid JSON number spellings that the Task Contract schema accepts.

## Exact-head CI and governance recheck

- PR #292 remains OPEN / DRAFT / UNMERGED at e46cea9cfd84bc49445bde5bcb38cb40f1adb902; base is PR #291 at bc2c97f7bc3bde38cf1eadb3ededdf895e22327a.
- PR #291 remains OPEN / DRAFT / UNMERGED at bc2c97f7bc3bde38cf1eadb3ededdf895e22327a.
- Formal reviews: PR #291 = 0; PR #292 = 0. No external independent reviewer is evidenced by this pass.
- Exact-head push workflow run 52972927275 for PR #292 SHA e46cea9cfd84bc49445bde5bcb38cb40f1adb902 is COMPLETED / SUCCESS. The single job completed successfully; 14/14 test files and 200/200 tests are recorded in the PASS408 evidence. npm run check, pinned zizmor v1.33.1 and deterministic Pages staging-package validation succeeded. Push-only preview artifact build/upload steps were skipped; no deployment occurred.
- The separate commit-status endpoint reports PENDING with zero status contexts; this is not a failed check-run. The successful Actions check-run remains the exact-head CI evidence.
- Canonical branch Основной remains at a831f4a76c66ef12474f8ab4a7ea899d751de4fd.
- Ruleset #26550182 is ACTIVE on refs/heads/Основной; PR required, deletion/non-fast-forward prohibited, review-thread resolution required, no bypass actors, configured approval count 0. The project's independent-review gate remains unmet.
- Issues #94 and #96 remain OPEN. The five-profile model is current: Gemini CLI research, Claude Code single implementation owner, conditional Aider patches, OpenHands testing and Goose audit. The five profiles do not imply five mandatory child jobs per /next. All admission, provenance, lease/fencing, recovery, quota, no-secret, governance and acceptance gates remain in force.

## Execution and safety ledger

- Gemini CLI: NOT RUN.
- Claude Code: NOT RUN.
- Aider: NOT RUN.
- OpenHands: NOT RUN.
- Goose: NOT RUN.
- Approved controller/agent run IDs: none.
- Provider calls: 0.
- Secret values read: 0.
- Hosted D1 operations: 0.
- Cloudflare writes/deployments: 0.
- Production mutations: 0.
- Merges: 0.
- Source/workflow/migration/dependency changes: 0.
- Actual engineering wall time: NOT RECORDED.

## Verdict and next bounded pass

- PASS409 review activity: SUCCEEDED WITH FINDINGS.
- PR #292 seal: NOT QUALIFIED until F-409-01 is fixed and exact-head CI passes again.
- PR #291 Task Contract: structural validator only; F-409-02 must be resolved before any executor consumes its path scope.
- Independent external security audit: NOT RUN.
- Live dispatch: NOT RUN / remains disabled.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

Next bounded pass: correct the JSON number scanner and add lexical-number regression tests; specify and test deny-overrides path-scope semantics without wiring a dispatcher. Preserve all dispatch-off gates and do not merge the stack.
