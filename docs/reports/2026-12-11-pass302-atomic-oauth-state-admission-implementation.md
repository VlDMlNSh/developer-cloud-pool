# Pass 302 — atomic OAuth state admission implementation — 2026-12-11

## Status

**Implementation committed to draft PR; exact-head CI RUNNING.** Code review and qualification remain NOT VERIFIED. Contour A remains NOT ACCEPTED; Contour B remains BLOCKED.

## Frozen target and scope

- Canonical branch `Основной` observed at `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Parent PR #248 head: `c0d5c67b0041b7cdc57d1208968ee70da046e310`.
- Implementation branch: `fix/pass301-atomic-oauth-state-admission-2026-12-11`.
- Draft PR #252: https://github.com/VlDMlNSh/developer-cloud-pool/pull/252
- Exact reviewed head at documentation time: `8dd95d28530cb348d0ee3ded437234efa6ae6d6c`.
- PR #252 base is PR #248 branch `fix/pass293-atomic-oauth-admission-2026-12-11` @ `c0d5c67b0041b7cdc57d1208968ee70da046e310`. This is a stacked draft, not canonical.
- Scope limited to OAuth state admission atomicity and its Workers runtime tests.

## Implementation

- Generate OAuth state, PKCE verifier/challenge, Turnstile fingerprint and state hash before durable admission.
- Extend `AuthStore.admitOAuthStartAttempt()` so a single synchronous Durable Object SQLite transaction checks replay, OAuth-state capacity, replay-ledger capacity and rate limits, then inserts OAuth state + Turnstile fingerprint + OAuth-start event.
- A full 50-row OAuth state table returns typed `state-capacity` with retry timing. The denial writes no new state, fingerprint or rate event.
- Remove the separate `createOAuthState()` write method, eliminating the split route-level operation.
- Add expiry pruning and alarm rescheduling for OAuth states, Turnstile fingerprints and rate events.
- Preserve the previous internal RPC call shape via an overload for existing internal callers/tests. The production route uses independent generated OAuth state and PKCE verifier values.
- Regression tests cover state consumption after eviction, concurrent single-use consumption, capacity denial, freeing a slot and retrying the same challenge, and combined capacity expiry.

## Reuse First

- **ADAPT** existing Cloudflare Durable Object `transactionSync`; no new storage service or lock.
- **REUSE** existing HMAC client identity, SHA-256 token fingerprinting, PKCE implementation and Vitest Workers runtime harness.
- **BUILD** no new dependencies or external service. No new OSS component is justified for this correction.

## Evidence

- PR #252 created as OPEN / DRAFT / UNMERGED; parent PR #248 remains OPEN / DRAFT.
- Exact-head workflow run [#48744397189](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48744397189), workflow Jarvis Cloud Core, head `8dd95d28530cb348d0ee3ded437234efa6ae6d6c`, was IN_PROGRESS at last check. Checkout and Node setup completed; dependency installation was in progress; runtime tests, contract tests, lint/typecheck and build were pending.
- No local test runner is available through the GitHub connector. Therefore test result is NOT VERIFIED until exact-head workflow completes.
- PR #252 formal reviews: 0. Independent security review: NOT RUN.
- Issue #239 remains OPEN.
- No merge, deploy, production changes, live Turnstile/GitHub OAuth requests, secret reads, Gemini/Claude dispatch or hosted D1 mutations.

## Risks and open verification

1. Confirm TypeScript overload compatibility with Durable Object RPC typing.
2. Confirm Workers SQLite `transactionSync` rolls back all three writes on constraint/runtime exceptions.
3. Confirm new capacity/retry regression and all existing runtime tests pass.
4. Review whether the legacy overload should remain after all callers migrate; it only derives a valid test/internal verifier from the token hash and is not used by the production route.
5. Validate complete stacked PR chain #241 → #243 → #248 → #252 against current canonical HEAD; exact-head success for #252 alone is not full-stack acceptance.
6. Independent security review and hosted runtime/browser qualification remain required.

## Metrics

- Changed source files: 1 (`cloudflare/jarvis-core/src/server.ts`).
- Changed test files: 1 (`cloudflare/jarvis-core/runtime-tests/auth-store.test.ts`).
- New regression scenarios: 1 explicit state-capacity no-consumption/retry scenario; existing state lifecycle tests migrated to the atomic API.
- Exact-head CI: RUNNING (run #48744397189).
- Formal reviews: 0.
- Execution time: not measured; no time estimate asserted.
- Confirmed defect targeted: 1 atomicity defect. No new security bypass finding asserted.

## Next step

Poll exact-head run #48744397189 to completion, inspect failing logs if any, correct the patch and rerun. If successful, request independent security review and then rebase/reconcile the full PR stack on current canonical HEAD. Do not merge while draft, unreviewed, or not fully qualified.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
