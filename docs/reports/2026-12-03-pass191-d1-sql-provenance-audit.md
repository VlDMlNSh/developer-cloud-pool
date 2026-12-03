# PASS 191 — D1 SQL and provenance audit

Date: 2026-12-03

## Scope and target

- Canonical default branch: `Основной`, SHA `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Audited candidate: PR #228, branch `integration/pass189-d1-validation-2026-12-03`, exact head `b93de66ce90b25248eb2f34bfb0a027a35450189`.
- Scope: static review of migrations 0001–0018, owner-/next event and API-attestation modules, lease adapter and lease tests. No code or SQL changed.
- Reuse First: reused existing Workers/Vitest/Miniflare D1 harness, native SQLite triggers/constraints, and already-pinned zizmor workflow scanner. No new OSS dependency or package was introduced.

## Evidence recheck

- PR #228 remains OPEN / DRAFT / UNMERGED; 44 changed files; no merge performed.
- Exact-head D1 run #47179247624: SUCCESS on `b93de66ce90b25248eb2f34bfb0a027a35450189`; job #144513554064 completed successfully. Logs show 9/9 test files and 140/140 tests passed (5.68s); zizmor 1.33.1 reported no findings for the single workflow file scanned.
- Exact-head Pool Contract run #47179263852: SUCCESS.
- PR formal reviews: 0; review threads: 0.
- Active ruleset #26550182 requires PR flow and review-thread resolution, but zero approvals and no required reviewers.
- Issue #140 remains OPEN and explicitly lists independent/external review requests as out of scope. This conflicts with project acceptance policy requiring independent security review. Governance conflict is unresolved.
- Canonical branch does not contain the Gemini batch dispatch controller or the owner /next ingress controller. Dispatch remains NOT RUN / BLOCKED.

## Static audit results

### F-191-01 — API-attestation sentinel is accepted on new receipt inserts

Severity: HIGH for ingress qualification; no live exploit path is established because the controller is absent and dispatch remains false.

Migration 0018 adds attestation columns with empty/zero defaults and an INSERT trigger that accepts either (a) a fully populated v1 attestation or (b) an all-empty legacy sentinel tuple. The trigger does not distinguish pre-migration legacy rows from new inserts. Therefore a new source-comment receipt can still be inserted without API-attestation fields if the migration 0017 admission-chain guard passes. The legacy non-attested `admitGitHubNextEvent` composition remains exported alongside `admitGitHubNextAttestedEvent`.

This is a database-level trust-policy ambiguity, not proof of external exploitability. Before enabling any live ingress, decide whether all new receipts must be API-attested. If yes, retain legacy rows for reads but reject empty-sentinel values on INSERT after migration 0018, and add a direct-SQL negative test plus adapter tests proving only the attested path can create new receipts.

### F-191-02 — lease acquisition does not itself revalidate route qualification freshness/revocation

Severity: MEDIUM / qualification blocker pending contract clarification.

`acquireAttemptLease` authenticates an executor and binds executor/profile/task/attempt, then the SQL lease guards enforce task/attempt state, generation fencing and lease expiry. The lease adapter query and migration 0014 lease trigger do not join `pool_route_qualifications` or verify qualification status, revocation version or `valid_until`. Route qualification is checked during admission and source-receipt binding, but a route can subsequently be revoked or expire before lease acquisition.

The injected executor authenticator may enforce an external route policy, but its documented contract does not require route/qualification identity or freshness checks. No live execution is authorized today. Before executor enablement, define whether qualification is a one-time admission snapshot or must remain valid at lease acquisition. If current validity is required, bind qualification identity into lease admission and add a D1 guard plus revoke/expiry-between-admission-and-lease tests.

### F-191-03 — Workers verifier rejects otherwise-valid JSON whitespace

Severity: LOW / correctness defect; fail-closed behavior.

In `proofs/d1-ledger/src/owner-next-envelope.mjs`, the whitespace character class in `assertNoDuplicateJsonKeys` is double-escaped (the regex contains literal backslash-u sequences rather than JSON whitespace escapes). As a result, valid pretty-printed JSON containing spaces, tabs or line breaks is not consumed by the whitespace scanner and is rejected as invalid JSON. The parallel Node parser in `scripts/owner-next-api-attestation-envelope.mjs` uses the correct character class. Current collector output uses compact `JSON.stringify`, so the known path emits no whitespace; this is not evidence of a bypass. Existing 13 envelope tests do not cover pretty-printed JSON.

Repair the regex to match JSON whitespace and add tests for spaces, tabs, CR/LF, compact input and duplicate keys whose property names use escaped Unicode spellings.

### F-191-04 — API collector trust-boundary module lacks direct test coverage

Severity: MEDIUM / NOT VERIFIED.

The 9-file / 140-test suite includes worker-side envelope verification and D1 composition tests, but no test file exercises `scripts/owner-next-api-envelope.mjs` as a collector. The bounded collector implements fixed-origin API requests, redirects disabled, response-size limit, timeout, API identity cross-checks, default-ref/run SHA comparison and Git blob SHA verification. Those behaviors were inspected statically but are not established by the reported Vitest run. Add mocked-fetch tests for origin/path traversal, redirects, oversized and malformed responses, timeout, API identity mismatch, default-ref movement, workflow metadata mismatch and blob SHA mismatch.

## Positive controls observed

- Migrations 0001–0018 form one D1 ledger lineage. The canonical task-ready outbox is `pool_task_delivery_outbox`; migration 0016 blocks writes to retired per-approval claim/outbox tables.
- Admission and commit receipts have cross-row identity checks and append-only guards; approval identity and consumption are constrained.
- Lease fencing enforces monotonic generation, bounded TTL, same-owner renewal and current-attempt terminalization.
- Source-comment receipts bind owner/repository/Issue #96, event identity, target/workflow provenance, admission, attempt, route qualification and commit receipt.
- All inspected admission/lease/event result paths preserve `dispatch:false` and `executionAuthorized:false`.
- No confirmed SQL injection or mutable receipt identity bypass was established in this static pass.

## Limitations and actions

- This was an internal static audit, not an independent security review.
- No local tests were executed in this pass; CI evidence above was re-read from exact-head logs.
- Miniflare/Workers local D1 tests do not establish hosted D1 semantics, live GitHub webhook authenticity, trusted production clock/authenticator, provider quota, real executor behavior, remote UI, or production isolation.
- No secrets were read; no hosted D1, provider calls, dispatch, executor launch, deployment, merge or production mutation occurred.

## Metrics

- Code/SQL changes: 0.
- Documentation artifacts: report + checkpoint + Context Window update.
- New dependencies: 0.
- CI evidence: 2 exact-head successful workflows; 9/9 files, 140/140 tests; scoped zizmor no findings.
- Newly recorded review findings: 4 (1 HIGH trust-policy ambiguity, 2 MEDIUM qualification/coverage gates, 1 LOW parser correctness defect).
- Formal PR reviews: 0.
- Actual engineering time, throughput, runtime cost and provider quota: NOT MEASURED.

## Decision

PR #228 stays Draft and unmerged. Contour A remains BLOCKED / NOT ACCEPTED. Contour B remains BLOCKED. Gemini/Claude dispatch remains NOT RUN. Next bounded pass: implement and test the attestation INSERT policy and parser fix on a dedicated branch, add collector tests, then repeat exact-head CI and request a genuinely independent review under an explicit governance scope.
