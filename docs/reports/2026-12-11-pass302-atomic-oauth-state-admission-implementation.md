# Pass 302 — atomic OAuth state admission implementation — 2026-12-11

## Status

**Implementation committed to draft PR; first CI attempt FAILED on one regression assertion; correction committed; second exact-head CI RUNNING.** Qualification remains NOT VERIFIED. Contour A NOT ACCEPTED; Contour B BLOCKED.

## Frozen target and scope

- Canonical branch `Основной` observed at `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Parent PR #248 head: `c0d5c67b0041b7cdc57d1208968ee70da046e310`.
- Implementation branch: `fix/pass301-atomic-oauth-state-admission-2026-12-11`.
- Draft PR #252: https://github.com/VlDMlNSh/developer-cloud-pool/pull/252
- Current exact head: `a72363439b84c7633bea1827051fad1496892ca7`.
- PR #252 base is PR #248 branch `fix/pass293-atomic-oauth-admission-2026-12-11` @ `c0d5c67b0041b7cdc57d1208968ee70da046e310`. Stacked draft; not canonical.
- Scope limited to OAuth state admission atomicity and Workers runtime tests.

## Implementation

- Generate OAuth state, PKCE verifier/challenge, Turnstile fingerprint and state hash before durable admission.
- Extend `AuthStore.admitOAuthStartAttempt()` so one synchronous Durable Object SQLite transaction checks replay, OAuth-state capacity, replay-ledger capacity and rate limits, then inserts OAuth state + Turnstile fingerprint + OAuth-start event.
- A full 50-row OAuth state table returns typed `state-capacity` with retry timing. Denial writes no new state, fingerprint or rate event.
- Remove separate `createOAuthState()` write method.
- Add expiry pruning and alarm rescheduling for OAuth states, Turnstile fingerprints and rate events.
- Preserve the prior internal RPC call shape through an overload for existing internal callers/tests. The production route uses independent generated OAuth state and PKCE verifier values.
- Regression tests cover state consumption after eviction, concurrent single-use consumption, capacity denial, freeing a slot and retrying the same challenge, and combined capacity expiry.

## Reuse First

- **ADAPT** existing Cloudflare Durable Object `transactionSync`; no new storage service or lock.
- **REUSE** existing HMAC client identity, SHA-256 token fingerprinting, PKCE implementation and Vitest Workers runtime harness.
- **BUILD** no new dependencies or external service.

## CI evidence

- First exact-head run [#48744397189](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48744397189), head `8dd95d28530cb348d0ee3ded437234efa6ae6d6c`: FAILED in Workers runtime integration tests. 25 tests passed, 1 failed. Failure: retry after releasing an OAuth state still hit replay-ledger `capacity`; the original test had filled both state and replay tables, so it did not isolate the legacy-state-only condition.
- Corrected the regression to seed 50 pre-existing `oauth_states` rows directly in the Workers runtime test without creating Turnstile/rate events; then assert denial, free one state and retry the same challenge. This tests the actual migration/legacy-table scenario and no-consumption guarantee.
- Second exact-head run [#48744599108](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48744599108), head `a72363439b84c7633bea1827051fad1496892ca7`: IN_PROGRESS at last check; checkout started, tests pending. No claim of passing.
- Local tests not run separately; the GitHub Actions Workers runtime suite is the execution evidence.
- PR #252 formal reviews: 0. Independent security review: NOT RUN. Issue #239 remains OPEN.

## Risks and open verification

1. Confirm TypeScript overload compatibility with Durable Object RPC typing.
2. Confirm Workers SQLite `transactionSync` rolls back all three writes on constraint/runtime exceptions.
3. Confirm latest exact-head runtime regression and all existing tests pass.
4. Review whether the legacy overload should remain after all callers migrate; it is not used by the production route.
5. Validate complete stacked PR chain #241 → #243 → #248 → #252 against current canonical HEAD; exact-head success for #252 alone is not full-stack acceptance.
6. Independent security review and hosted runtime/browser qualification remain required.

## Metrics

- Changed source files: 1 (`cloudflare/jarvis-core/src/server.ts`).
- Changed test files: 1 (`cloudflare/jarvis-core/runtime-tests/auth-store.test.ts`).
- CI: 1 failed exact-head run; second exact-head run running.
- First run tests: 25 passed / 1 failed.
- Formal reviews: 0.
- Execution time: not measured; no time estimate asserted.
- Confirmed defect targeted: 1 atomicity defect. No new auth-bypass finding asserted.

## Next step

Poll run #48744599108. If it fails, inspect the exact assertion/log and correct; if it passes, obtain independent security review and reconcile the full PR stack on current canonical HEAD. Do not merge while draft, unreviewed, or not fully qualified.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
