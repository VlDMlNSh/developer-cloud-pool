# Pass 205 — Telegram Mini App initData cryptographic verifier

Date: 2026-12-05

Status: VERIFIED — pure HMAC verifier and exact-head CI. NOT integrated into a live route, NOT owner-linked, NOT qualified for production use.

## Frozen scope

- Canonical default branch: `Основной` @ `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Parent implementation baseline: Pass 204 PR #232 / `feat/pass204-telegram-adapter-validator` @ `a528497eb1a5bdd43ad6789d04afe1980b2f4391`.
- Working branch: `feat/pass205-telegram-initdata-crypto`.
- PR #233: Draft, stacked on PR #232's branch.
- Scope: verify Telegram Mini App raw `initData` cryptographically; keep identity distinct from owner authorization.
- Prohibited: bot creation, Telegram API calls, real credential reads, OIDC callback/deployment, D1 writes, admission, dispatch, merge, production changes and paid resources.

## Reuse First

| Candidate | Assessment | Decision |
|---|---|---|
| Web Crypto API | Platform HMAC-SHA-256 and `subtle.verify`; available in the intended modern Node/edge runtimes | REUSE |
| `@tma.js/init-data` | Current docs describe a Web Crypto implementation and recommend it; the surfaced v4 release is `4.0.0-rc.1`. The older `@tma.js/init-data-node` is superseded by the renamed package | DEFER until a stable current-major is verified and package-lock/CI integration is available |
| `oauth4webapi` 3.8.9 | MIT, zero runtime dependencies, Web API compatible; supports OIDC metadata discovery and Authorization Code + PKCE | REUSE candidate for a separate Telegram Login OIDC pass; NOT integrated |
| `jose` 6.2.19 | MIT, supports JWS/JWT/JWKS on Web Crypto/edge runtimes | DEFER; add only if the OIDC integration requires a separately owned JOSE boundary |

No third-party dependency was added.

## Implementation

Added `scripts/telegram-initdata-verifier.mjs`.

- Accepts raw query-string `initData` and a bot token injected by a trusted caller.
- Uses Telegram's HMAC-SHA-256 derivation: HMAC key `WebAppData`, message bot token; verifies the data-check string using the derived key.
- The data-check string contains all parsed key/value pairs except `hash`, sorted by key and LF-separated. A `signature` field is included in the HMAC check string when present; Telegram's separate third-party Ed25519 scheme excludes both `hash` and `signature`.
- Strict parser rejects malformed percent encoding, malformed segments/keys and duplicate parameters.
- Default freshness window 600 seconds; future clock skew 30 seconds; raw input default cap 16 KiB. Options are bounded and reject unknown keys.
- Requires a valid 64-hex HMAC, numeric `auth_date`, and a JSON user object with a positive safe-integer ID.
- Uses Web Crypto `subtle.verify` for HMAC verification. No token, derived key, or signature material is logged or returned.
- Success is `IDENTITY_VERIFIED_PENDING_OWNER_LINK`, returning only `provider=telegram`, the numeric subject and auth date.

Every response preserves `ownerAuthorized=false`, `dispatch=false`, `executionAuthorized=false`, `credentialsIssued=false`. This does not link the Telegram subject to the Cloud Pool owner and does not create a session, approval, task or admission receipt.

## Tests and exact-head evidence

- Added `tests/telegram-initdata-verifier.test.mjs`; tests generate signatures with a synthetic test-only token using Node's built-in `node:crypto`.
- Pool Contract Validation continues to run Pass 204's validator tests and the new verifier tests.
- Exact-head workflow run `47530698137`: COMPLETED / SUCCESS.
- Job `145707011614`: existing pool security contract validation PASS; all workflow YAML parsed; Node test runner PASS 14/14 (6 Pass 204 tests + 8 new Mini App verifier tests).
- Test cases cover valid HMAC, wrong token, tampered data, missing/malformed/stale/future auth date, duplicate parameters, malformed encoding, malformed hash, oversized input, invalid user identity, invalid options, signed `signature` field inclusion and unavailable bot credential.
- The exact tested code/test head is `7533e6e100e9188486abae5a0fcae49e3cfdd5fd`. Subsequent documentation-only commits may move the PR head; use the recorded run SHA when assessing this code result.

## Security limitations / not done

- This verifier is not wired to an HTTP route.
- A valid Telegram signature proves the payload was signed for the configured bot; it does not prove the Telegram account is the Cloud Pool owner.
- Owner linking must compare the verified numeric subject against an owner identity established by an already-authenticated Cloud Pool session.
- Durable anti-replay storage, one-time pairing, revocation, rate-limit persistence, task receipt/D1 admission and session management are NOT IMPLEMENTED here.
- Telegram Login OIDC is a separate Authorization Code + PKCE flow. Discovery metadata, client credentials, redirect allowlist, state/nonce persistence, issuer/audience validation and ID-token verification are NOT IMPLEMENTED.
- Pass 204's boolean fixture fields `signature_valid` and `paired_owner` remain synthetic test inputs, not production trust signals.
- Local execution in this chat: NOT RUN. Exact-head GitHub Actions is the execution evidence.
- No actual Telegram bot, Telegram network call, real bot credential, user data, secret read, provider call, agent dispatch, D1 write, deployment or production mutation occurred.

## Governance

- PR #233: OPEN / DRAFT / UNMERGED; base `feat/pass204-telegram-adapter-validator` @ `a528497eb1a5bdd43ad6789d04afe1980b2f4391`; head at the last GitHub recheck `7533e6e100e9188486abae5a0fcae49e3cfdd5fd`.
- PR #232 (parent): OPEN / DRAFT / UNMERGED at `a528497eb1a5bdd43ad6789d04afe1980b2f4391`.
- PR #233 formal reviews: 0; inline review comments: 0. No merge attempted.
- Active ruleset #26550182 targets only `refs/heads/Основной`; deletion and non-fast-forward are prohibited; PR required; required approving review count is 0; review-thread resolution is required; bypass list is empty and current user cannot bypass.
- Direct branch-protection endpoint remains HTTP 403 / NOT VERIFIED.
- Issues #94 and #96 remain OPEN; controller dispatch gates remain fail-closed.

## Metrics

- Files added/changed: 4 (verifier module, tests, contract, workflow).
- Verified CI test assertions: 14/14.
- New dependencies: 0.
- Real provider/Telegram/agent calls: 0.
- Actual elapsed time: NOT MEASURED.
- Performance change: NOT MEASURED.
- Defects found in final CI: 0.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## Next

Implement the Telegram owner-link boundary against the already-authenticated Web Console owner session, including durable pairing/revocation, replay/idempotency storage and adversarial tests. Keep Telegram ingress pending-only until those controls are connected to the canonical admission ledger. Address Telegram Login OIDC as a separate pass using the approved Authorization Code + PKCE design.

Canonical MediaHub map (separate repository/control plane): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md

Primary sources:
- Telegram Mini Apps validation: https://core.telegram.org/bots/webapps
- Telegram Login OIDC: https://core.telegram.org/bots/telegram-login
- tma.js init-data package: https://github.com/Telegram-Mini-Apps/tma.js/tree/master/packages/init-data
- oauth4webapi: https://github.com/panva/oauth4webapi
- jose: https://github.com/panva/jose
