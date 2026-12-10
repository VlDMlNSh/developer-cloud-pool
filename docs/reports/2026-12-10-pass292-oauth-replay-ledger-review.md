# Pass 292 — OAuth Turnstile replay-ledger admission review

Date: 2026-12-10

## Status

- Reconciliation correction: the Pass 291 working branch does exist. Direct branch-path lookup returned 404 because the slash-containing ref was not URL-encoded; paginated branch listing confirms `ops/agent-browser-runner-setup-2026-12-10` at `f95e34bd2839e455209f26122a18bf65fb8d5192`. This was a lookup-path issue, not branch deletion.

- Static source review: **VERIFIED** for the exact PR #243 head.
- Security finding: **OPEN — HIGH availability / denial-of-service risk**.
- Remediation: **NOT IMPLEMENTED** in this pass.
- PR #243: **OPEN / DRAFT / UNMERGED**.
- Issue #239: **OPEN**.
- Contour A: **BLOCKED / NOT ACCEPTED**. Contour B remains **BLOCKED**.

## Target and scope

- Target SHA: `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23` (PR #243 head).
- PR #243 branch: `feat/pass238-turnstile-oauth-gate-2026-12-08`.
- PR base: `bc5b79274234cb9e7ff495cb5149519f9a617f5c` (PR #241 head).
- Scope: static review of `cloudflare/jarvis-core/src/server.ts`, `runtime-tests/auth-store.test.ts`, `runtime-tests/worker-http.test.ts`, and `src/auth-policy.mjs`, specifically Turnstile token redemption and OAuth rate-limit ordering.
- Prohibited: secret reads, live Siteverify calls, OAuth provider calls, deployments, production changes, merges, workflow dispatch, paid fallback and Contour B.

## Reproduction from code

In `startGitHubOAuth()` the exact order is:

1. Verify the submitted token with Siteverify.
2. Call `AuthStore.consumeTurnstileToken()`, inserting the SHA-256 token fingerprint into `turnstile_tokens`.
3. Call `AuthStore.consumeOAuthStartAttempt()`, which enforces 10 attempts per client / 10 minutes and 50 attempts globally / 10 minutes.
4. Only then create OAuth state.

The replay table independently rejects insertion when it already contains 50 unexpired fingerprints. The per-client limiter allows at most 10 events for one client. Importantly, the limiter records only allowed attempts, while token redemption happens before it.

Therefore, one client with 50 distinct Siteverify-valid tokens can:
- redeem and persist 50 fingerprints;
- pass the per-client limiter on the first 10 attempts;
- be rejected by the per-client limiter on the remaining 40 attempts;
- nevertheless fill the global 50-row replay ledger.

A legitimate owner from another client identity then encounters replay-ledger capacity denial even though the OAuth global event budget has only consumed 10 of 50 slots. The ledger entries persist for up to five minutes. This creates a denial-of-service window independent of the global OAuth rate-limit budget.

This is a deterministic code-path finding, not evidence that an attack occurred in a live deployment.

## Test coverage gap

The existing Workers runtime tests cover:
- per-client rate limiting separately;
- global rate limiting separately;
- replay-ledger capacity separately;
- concurrent replay of one fingerprint separately.

They do not test the composition of the two admission controls. There is no test asserting that per-client/global rate-limit denials do not consume replay-ledger capacity, nor a test that an owner remains admissible after one source has exhausted its per-client allowance using distinct valid tokens.

## Remediation direction

Use one Durable Object admission operation that binds token replay protection and OAuth rate-limit admission:

1. Validate Siteverify first (no state allocation).
2. In the single AuthStore DO turn, derive/verify the pseudonymous client identity and check whether the fingerprint is already redeemed.
3. Evaluate the per-client and global OAuth limits.
4. Only if both rate-limit and replay checks pass, persist the fingerprint and the OAuth admission event as one atomic state transition.
5. On replay, reject without consuming an OAuth rate-limit event.
6. On per-client/global denial, do not consume replay-ledger capacity.
7. Keep a bounded replay ledger; preserve fail-closed behavior and deterministic retry semantics.
8. Add runtime tests for 50 unique challenge tokens from one client (10 allowed, subsequent attempts client-limited without filling replay ledger), owner admission from another client while global budget remains, global saturation, concurrent duplicate replay, ledger expiry and isolate eviction.

Prefer existing Durable Object SQLite and existing Turnstile. **ADAPT / REUSE**; no new dependency or custom challenge system is justified. Confirm supported synchronous transaction semantics against the pinned Workers types/runtime before implementation; do not assume multiple SQLite statements are crash-atomic merely because no JavaScript await occurs between them.

## Reuse First

- Cloudflare Turnstile: REUSE existing first-party challenge + Siteverify integration; no new package.
- Existing AuthStore Durable Object SQLite: ADAPT for combined admission and durable replay protection.
- Existing Cloudflare Workers Vitest plugin / local workerd: REUSE for deterministic runtime regression tests.
- No new OSS dependency introduced.

## CI / review evidence

- Exact PR-head workflow: [Jarvis Cloud Core run 48102720733](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48102720733) — SUCCESS on `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`.
- Job: `147606075621`, job `verify` — SUCCESS.
- Steps: committed lockfile install, production and full dependency audits, binding types, Workers runtime integration tests, contract tests, lint/typecheck and production build — all SUCCESS.
- Formal PR #243 reviews: 0.
- PR #243 review threads: 0.
- CI success does not negate the uncovered composition defect; existing tests do not exercise the identified sequence.

## Agent execution

- Gemini Agents 1–4: **NOT RUN**; approved controller gates not established.
- Claude Code server 3: **NOT VERIFIED**.
- Independent security review: **NOT RUN**. This pass is an author-side static review, not independent approval.

## Metrics and boundaries

- Actual engineering time: **NOT MEASURED**.
- Estimated time: not stated; no reliable task-duration baseline.
- Code changes: none.
- Tests executed in this pass: none; existing exact-head CI evidence is cited above.
- Live attack / deployment verification: **NOT RUN**.
- Secrets or credentials read: none.
- Production changes / deploy / merge: none.
- Critical path: fix this admission ordering, add composition tests, rerun exact-head CI, then obtain independent final-SHA security review and hosted ingress qualification.

## Next mission

Create a small stacked remediation branch from `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`, implement the combined Durable Object admission transition with verified transaction semantics, add regression tests for one-client replay-ledger exhaustion and cross-client owner recovery, run the exact-head Workers runtime suite and CI, then request independent review. Keep PR #243 draft until the remediation stack passes. Do not deploy or configure OAuth/Turnstile credentials.
