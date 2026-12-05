# Pass 205 checkpoint — Telegram Mini App initData cryptographic verifier

Date: 2026-12-05
Status: VERIFIED — exact-head CI SUCCESS; not owner-linked, not deployed, not production-qualified.

- Canonical default SHA: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Parent Pass 204 PR #232 HEAD: `a528497eb1a5bdd43ad6789d04afe1980b2f4391`; OPEN/DRAFT/UNMERGED.
- Pass 205 branch: `feat/pass205-telegram-initdata-crypto`; PR #233 stacks on the Pass 204 branch.
- Verifier: `scripts/telegram-initdata-verifier.mjs`.
- Tests: `tests/telegram-initdata-verifier.test.mjs`.
- Contract: `docs/contracts/telegram-initdata-crypto-verification-v1.md`.
- Workflow: Pool Contract Validation now runs both Telegram adapter and initData verifier test files for PRs based on the Pass 204 branch.
- Exact tested code/test SHA: `7533e6e100e9188486abae5a0fcae49e3cfdd5fd`.
- Exact-head Actions run `47530698137`: COMPLETED/SUCCESS; 14/14 tests; pool security contracts and YAML validation passed.
- Default initData age 600s, clock skew 30s, raw request cap 16 KiB; Web Crypto HMAC verified with `subtle.verify`.
- Success status is `IDENTITY_VERIFIED_PENDING_OWNER_LINK`; no owner authorization, dispatch, execution authorization or credentials issued.
- No third-party dependency, actual bot token, Telegram network call, D1 write, owner session, dispatch, deployment or production mutation.
- OIDC remains separate/not implemented. `oauth4webapi` 3.8.9 is a future REUSE candidate; `@tma.js/init-data` current v4 candidate is still surfaced as RC 4.0.0-rc.1 and was deferred.
- PR #233 OPEN/DRAFT/UNMERGED; formal reviews 0; inline comments 0. PR #232 parent remains OPEN/DRAFT/UNMERGED.
- Ruleset #26550182 active for canonical `Основной`; PR required, zero required approvals, review-thread resolution required, no bypass actors. Direct branch-protection read 403.
- Issues #94 and #96 remain OPEN. Dispatch gates remain fail-closed.
- Contour A NOT ACCEPTED; Contour B BLOCKED.
- Next: authenticated-owner pairing, durable revocation/replay ledger and pending-only admission bridge; OIDC stays a separate pass.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
