# Pass 206 — Telegram owner pairing and revocation ledger

Date: 2026-12-05

Status: VERIFIED — isolated synthetic Workers/D1 proof and exact-head CI. NOT integrated into the production Worker or Web Console; no live Telegram or owner session was used.

## Frozen scope

- D1 proof parent: PR #230, branch `fix/pass194-require-api-attestation-inserts-2026-12-03`.
- Target/base SHA: `fdf6a94e750834158fa0ddf1e4fe07c67fe9cbbc`.
- Working branch: `feat/pass206-telegram-owner-pairing-ledger`.
- PR #234: Draft, open, unmerged, stacked on PR #230.
- Scope: additive migration 0019, a fail-closed pairing adapter, local D1 tests and preservation of historical receipt upgrade behavior.
- Prohibited: live Telegram, real bot credentials, secret reads, hosted D1, production session changes, task admission, dispatch, deployment, merge and paid resources.

## Fresh source and lineage audit

- Canonical default branch `Основной` was rechecked at `34e8c055d20874966382a9de1b0c4ed341a667d2`. It remains a separate, sparse canonical branch and does not contain the D1 proof package.
- The existing D1 proof lineage is still a separate Draft chain: PR #227 (clean-base ledger), #228 (local D1 CI), #229 (JSON parser correction), #230 (API-attested source receipts). These PRs are OPEN/DRAFT/UNMERGED.
- Pass 206 deliberately branches from PR #230's head `fdf6a94e750834158fa0ddf1e4fe07c67fe9cbbc`, not from canonical, to preserve migration 0001–0018 and the existing historical-source receipt upgrade.
- Existing D1 README confirms that the Workers/D1 proof is local-only, synthetic, not mounted in the product Worker or Web Console, and does not dispatch.

## Reuse First

- REUSE the existing `proofs/d1-ledger` Workers Vitest/Miniflare harness and migration-upgrade fixtures.
- REUSE the current D1 source-comment receipt and API-attestation lineage; migration 0019 is additive and does not alter migrations 0017/0018.
- BUILD only the minimal Telegram pairing state machine because no existing Telegram owner-pairing table or adapter exists in the inspected D1 chain.
- No dependencies were added; exact lockfile dependencies remain unchanged.

## Work completed

1. Added `proofs/d1-ledger/migrations/0019_create_telegram_owner_pairing_ledger.sql`.
   - Creates `pool_telegram_owner_pairings` with states pending, linked, revoked and expired.
   - Stores a SHA-256 digest of a 256-bit random, one-time pairing token; raw token is returned once and never persisted.
   - Bounds challenge lifetime to 300 seconds.
   - Adds partial unique indexes: one active Telegram subject per owner, one active owner per Telegram subject, one pending challenge per owner, and one-time use of an initData proof digest.
   - Enforces pending-only inserts, immutable pairing identity fields, legal state transitions, `dispatch_enabled=0`, and no deletion of historical evidence.

2. Added `proofs/d1-ledger/src/telegram-owner-pairing.mjs`.
   - Challenge creation requires an injected trusted owner-session authenticator. Accepted principal shape is fixed by the adapter contract: authenticated owner, issuer `cloud-pool.owner-session`, non-empty subject.
   - Pairing completion requires raw Mini App initData and an injected trusted Telegram verifier (the Pass 205 verifier can be wired behind this dependency in the eventual product runtime).
   - Rejects client-provided identity/authorization booleans; accepts only a verified Telegram subject in pending-owner-link state.
   - Uses primary-first D1 readback for the pairing result and reconciles an ambiguous write only when the exact persisted token/proof/identity tuple matches.
   - Revocation requires the same authenticated owner subject and preserves the record.

3. Added `proofs/d1-ledger/test/telegram-owner-pairing.test.ts` with nine tests.
   - Migration/index/trigger structure.
   - Authenticated-owner challenge creation and digest-only token persistence.
   - Missing/rejected owner-session verifier fails before touching storage.
   - Successful Telegram subject link and exact retry.
   - Wrong pairing token and forged privileged verifier result rejection.
   - Expiry before identity verification.
   - One-active-link uniqueness, cross-owner collision rejection and owner-scoped revocation.
   - Lost-acknowledgement reconciliation by primary readback.
   - Immutable identity and no-delete evidence.

4. Updated the D1 migration manifest to 0019, the schema-0010 forward-upgrade path through 0019, historical 0017/0018 receipt-preservation test through 0019, and the D1 proof README.

## Authority and security boundary

- The owner-session authenticator is an injected trust-root dependency. This pass does not implement or mint the Web Console session and does not prove a production owner session exists.
- The Telegram verifier is injected; test verifier uses synthetic identities only. No real Telegram bot token, user data or Telegram request is used.
- The pairing adapter stores the Telegram subject only after the trusted verifier returns the Pass 205 `IDENTITY_VERIFIED_PENDING_OWNER_LINK` result and its non-authorizing flags.
- The pairing ledger does not grant task admission, model selection, quota modification, executor assignment, approval, dispatch or credential issuance.
- Every adapter response preserves `dispatch=false`, `executionAuthorized=false`, `credentialsIssued=false`.
- D1 is local Miniflare/workerd only. The migration is not deployed to hosted D1 and no Worker route mounts the adapter.

## Verification

- Exact tested code/test head: `2ae6b00f192c07bd053de416bfcaabb21dcafb87`.
- Exact-head workflow run: `47531741523`, job `145710248287`: COMPLETED / SUCCESS.
- `zizmor` v1.33.1: no findings on the D1 proof workflow.
- Node.js 24.9.0 setup: PASS.
- `npm ci --ignore-scripts --no-audit --no-fund`: PASS.
- `npm run check`: PASS.
- `npm test`: PASS — 11 test files, 157 tests, 157 passed, 0 failed.
- New Telegram pairing suite: 9/9 passed.
- Historical source receipt upgrade test: 3/3 passed, preserving earlier rows under migration 0019.
- First CI attempt at prior head `e1997d7221426010b71e9c7bfa14ee4c2677c9b1` failed one assertion because SQLite evaluated the transition trigger before the separate immutability trigger. The UPDATE was rejected and row remained protected. Test was corrected to assert denial and unchanged persisted identity without depending on trigger execution order. Final exact-head run passes.
- Local interactive tests in this chat: NOT RUN; GitHub Actions exact-head run is the execution evidence.

## Governance

- PR #234: OPEN / DRAFT / UNMERGED; current documentation-updated head at final report refresh is recorded in the checkpoint/Context Window; tested code/test head was `2ae6b00f192c07bd053de416bfcaabb21dcafb87`; base PR #230 at `fdf6a94e750834158fa0ddf1e4fe07c67fe9cbbc`.
- PR #230 and its parent PRs #227–#229 remain Draft/unmerged; this PR must not be merged independently of that chain.
- No independent review was present at PR creation; recheck reviews before merge. No merge was attempted.
- Canonical ruleset #26550182 remains active only on `refs/heads/Основной`; pull request required, required approving review count currently 0, review-thread resolution required, no bypass actors. Direct branch-protection endpoint remains HTTP 403 / NOT VERIFIED.
- Issues #94 and #96 remain OPEN; dispatch remains fail-closed.

## Metrics

- PR #234 files changed: 10 total (7 D1 proof/runtime/test/README files plus 3 report/checkpoint/Context Window files).
- Migration count in local proof: 19.
- Tests passed on exact head: 157/157 across 11 files.
- New external dependencies: 0.
- Agent dispatches: 0 (NOT RUN).
- Telegram connections/messages: 0 (NOT RUN).
- Real credentials read: 0.
- Hosted D1 writes: 0.
- Deployment/merge/production mutations: 0.
- Actual elapsed time: NOT MEASURED.
- Performance change: NOT MEASURED.
- Confirmed runtime defects remaining in this bounded pass: none; product-session/crypto wiring and hosted qualification remain out of scope.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## Next

Reconcile the separate Pass 205 cryptographic verifier branch with the Pass 206 D1 ledger chain in one clean integration candidate, then run a real-code local D1 integration test where the fixed verifier closure calls the Pass 205 Web Crypto verifier. Keep owner-session authentication injected until the actual Web Console auth implementation is qualified. Do not add an HTTP route, live bot, hosted D1 or dispatch in that next pass.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## Final GitHub read-back

- The final read-back confirmed all three Pass 206 documents and all three key implementation/test files are present on the working branch.
- After the tested code/test head `2ae6b00f192c07bd053de416bfcaabb21dcafb87`, only report/checkpoint/Context Window documentation was added. The D1 runtime, migration, migration manifest and tests are unchanged from the passing exact-head run.
- PR #234 remains OPEN/DRAFT/UNMERGED; formal reviews 0; inline review comments 0. Do not merge the child branch independently of the unmerged D1 parent chain.
