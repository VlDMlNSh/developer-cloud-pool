# Pass 293 — Atomic OAuth replay and rate-limit admission

Date: 2026-12-11

## Status

- Pass 293 implementation: **VERIFIED** on the draft candidate branch by exact-head CI.
- Security correction: **VERIFIED on candidate code only; not merged, deployed, independently reviewed, or production-qualified**.
- PR #248: **OPEN / DRAFT / UNMERGED**; head `0ea4607721791c24117c82d217abaedc7cb23a83`; mergeable at final read-back.
- Parent PR #243: **OPEN / DRAFT / UNMERGED**; base of PR #248.
- Issue #239: **OPEN**.
- Contour A: **BLOCKED / NOT ACCEPTED**. Contour B remains **BLOCKED**.

## Target, scope and DoD

- Parent target SHA: `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23` (PR #243 head).
- Working branch: `fix/pass293-atomic-oauth-admission-2026-12-11`.
- Final code SHA: `0ea4607721791c24117c82d217abaedc7cb23a83`.
- PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/248
- Scope: close the Pass 292 replay-ledger exhaustion path by combining the Turnstile replay fingerprint and OAuth per-client/global rate-limit admission into one synchronous Durable Object SQLite transaction.
- DoD: reproduce the old defect with tests; implement the single atomic admission path; cover per-client abuse, owner recovery, duplicate replay, persistence/eviction and global capacity/expiry; update static contract; pass exact-head CI; inspect the final diff; leave draft pending independent review.

## Finding addressed

The prior `startGitHubOAuth()` path persisted the SHA-256 Turnstile fingerprint before evaluating the per-client/global OAuth rate limit. A single client could therefore submit 50 distinct Siteverify-valid challenges: 10 OAuth starts passed, while the subsequent 40 per-client denials still occupied the 50-entry replay ledger. A different legitimate client could then be denied for the remaining Turnstile TTL even though the OAuth event budget had only consumed 10 slots.

This was a deterministic static-code-path finding, not evidence of a live exploit.

## Implementation

- Added `AuthStore.admitOAuthStartAttempt(clientIp, tokenHash, expiresAt, now)`.
- HMAC pseudonymization of the edge IP occurs before the transaction; no raw client IP is persisted.
- Inside one `ctx.storage.transactionSync()`: prune expired rows; reject duplicate fingerprints; enforce the bounded legacy replay capacity; read active OAuth events; evaluate per-client/global limits; only on admission insert the token fingerprint and OAuth event together.
- Per-client/global denials return without inserting a fingerprint. Duplicate replay rejects without consuming an OAuth event. SQLite rollback protects the paired writes if an insert throws.
- `startGitHubOAuth()` now calls the combined admission method after successful server-side Siteverify. Replay returns 403; rate/capacity denials return 429; invalid internal state fails closed with 503.
- The next alarm is scheduled after the committed transaction on a best-effort basis. Every admission also prunes expired records, so failure to set an alarm does not remove the bounded cleanup path.
- Only a SHA-256 token fingerprint is persisted; the raw Turnstile token is not stored.
- No dependency, schema migration, deployment configuration or lockfile change was introduced.

Cloudflare transaction reference: https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/#transactions

## Reuse First

| Component | Decision | Rationale |
|---|---|---|
| Cloudflare Turnstile / Siteverify | REUSE | Existing first-party challenge and verification path retained. |
| AuthStore Durable Object SQLite | ADAPT | Existing SQLite-backed DO owns replay and rate-limit state; `transactionSync()` provides synchronous SQLite transaction semantics. |
| Cloudflare Workers Vitest plugin / workerd | REUSE | Existing installed runtime test stack exercises DO RPC and Worker HTTP behavior. |
| Additional OSS package | BUILD/REUSE not needed | No new dependency justified; avoid supply-chain and free-tier cost changes. |

## TDD and tests

### RED evidence

Test-only commit: `e7f50f8709f162d562dda0e5864ad84ebe18db85`.

Run: [GitHub Actions 48728378761](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48728378761).

The Workers/workerd run reproduced the HTTP failure: after 50 distinct challenges from one client, the second client received 429 instead of the expected 302. The three AuthStore cases also failed because the combined admission method had not yet been implemented. This established the expected RED state before the implementation commit.

### GREEN evidence

Final exact-head workflow: [Jarvis Cloud Core run 48728887455](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48728887455), job 149793078381 — **SUCCESS** on `0ea4607721791c24117c82d217abaedc7cb23a83`.

| Gate | Result |
|---|---|
| `npm ci --legacy-peer-deps` | SUCCESS |
| Production dependency audit | SUCCESS — 0 vulnerabilities |
| Full runtime-test dependency audit | SUCCESS — 0 total vulnerabilities |
| `wrangler types` | SUCCESS |
| Workers runtime integration | SUCCESS — 2 files, 28/28 tests |
| Contract tests | SUCCESS — 41/41 tests |
| `npm run check` (oxlint + TypeScript) | SUCCESS |
| `npm run build` (no deploy) | SUCCESS |

The Workers runtime suite covers:
- 50 unique challenges from one client: 10 admitted, 40 per-client limited, with a different owner client still admitted;
- concurrent duplicate challenge: exactly one admission;
- replay persistence across Durable Object isolate eviction;
- global capacity denial and recovery after expiry;
- HTTP routing and security headers for the owner recovery path.

The static contract now checks ordering: Siteverify → combined admission → synchronous transaction → replay lookup → rate-limit decision → token + event inserts.

CI initially found two follow-up test issues during iteration (a global-capacity assertion expected the wrong denial reason, and a source contract still referenced the old two-method flow). Both were corrected, then the final exact-head run passed every job step.

## Diff and provenance

Compare: https://github.com/VlDMlNSh/developer-cloud-pool/compare/cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23...0ea4607721791c24117c82d217abaedc7cb23a83

Final compare reports 4 commits ahead / 0 behind and exactly these four changed files:
- `cloudflare/jarvis-core/src/server.ts`
- `cloudflare/jarvis-core/runtime-tests/auth-store.test.ts`
- `cloudflare/jarvis-core/runtime-tests/worker-http.test.ts`
- `cloudflare/jarvis-core/tests/auth-runtime-contract.test.mjs`

No secrets were read, no production or live provider endpoints were called, no OAuth credentials were configured, and no deployment or merge occurred.

## Governance and review

- PR #248 is open, draft and unmerged. Formal reviews: 0. Review threads: 0.
- PR #243 remains open, draft and unmerged; PR #248 is stacked directly on its head.
- Issue #239 remains open; it must not be closed based on this single pass.
- Canonical default branch: `Основной`, HEAD `c0ab6a2e610901e3f070c59e895897416416c9a1`. No Pass 293 code was written there.
- Active ruleset 26550182 (`Основной — verified`) applies to the canonical branch; it requires PR and review-thread resolution. Its configured approving-review count is 0; independent security review remains a separate required qualification gate.
- Gemini Agents 1–4: **NOT RUN**; approved controller dispatch gates were not established in this pass.
- Claude Code server 3: **NOT VERIFIED**.
- Independent security review: **NOT RUN**. This implementation/test pass is not represented as an independent review.

## Residual limitations and risks

1. Legacy public AuthStore helpers `consumeTurnstileToken()` and `consumeOAuthStartAttempt()` remain for compatibility and legacy tests. The production HTTP OAuth-start route uses only the combined operation. A future cleanup should remove or explicitly deprecate the separate helpers to reduce accidental reintroduction of the unsafe sequence.
2. The tests use synthetic Turnstile tokens and mocked Siteverify; no live provider call was made.
3. The old replay ledger can retain pre-fix fingerprints until their existing short TTL expires. The combined path never adds new fingerprints for rejected attempts; any legacy full ledger naturally clears on expiry.
4. This patch verifies one security defect only. Responsive remote UI, executor pool, model routing, quota enforcement, secret/permission isolation, durable task scheduling, recovery, audit and independent Contour A qualification remain separate gates.

## Metrics

- Actual engineering time: **NOT MEASURED**. Workflow elapsed time was about 43 seconds (run start 06:30:50Z; completion 06:31:33Z); this is CI elapsed time, not human work time.
- Estimated engineering time: not stated; no calibrated basis.
- Dependency delta: 0.
- New CI run: 1 final exact-head success (plus two intermediate failing iterations and one expected RED run).
- Final runtime tests: 28/28; final contract tests: 41/41.
- Defects fixed in this pass: 1 HIGH availability path.
- Remaining critical blockers: independent security review, governance of stacked PRs, and full Contour A acceptance criteria.

## Next mission

Obtain an independent review of exact SHA `0ea4607721791c24117c82d217abaedc7cb23a83` through an approved reviewer/controller path; verify review identity and evidence; fix any findings; rerun exact-head CI. Keep PR #248 and parent PR #243 draft until review and all PR governance gates are satisfied. Do not merge or deploy. Continue Contour A only; Contour B stays blocked until Contour A is formally ACCEPTED.
