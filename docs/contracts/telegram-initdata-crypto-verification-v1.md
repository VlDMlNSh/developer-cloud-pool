# Telegram Mini App initData cryptographic verification contract v1

Status: IMPLEMENTATION CANDIDATE / TESTED IN CI ONLY. Not wired to an HTTP route or live Telegram bot.

## Trust boundary

The client must submit raw `Telegram.WebApp.initData`. Never accept `initDataUnsafe`, parsed user objects, `signature_valid`, usernames, display names, or a client-supplied owner flag as proof of identity.

## HMAC validation

The verifier implements Telegram's bot-token validation algorithm:

1. Parse the raw query string strictly; reject malformed percent encoding, empty segments, malformed keys and duplicate keys.
2. Require one 64-hex-character `hash` and a valid numeric `auth_date`.
3. Build the data-check string from all key/value pairs except `hash`, sorted lexicographically by key and joined with LF.
4. Derive the HMAC key using HMAC-SHA-256 with key `WebAppData` and message equal to the bot token.
5. Verify the received hash using HMAC-SHA-256 and Web Crypto `subtle.verify`.
6. Enforce a bounded age (default 600 seconds) and future clock skew (default 30 seconds).
7. Parse `user` only after the signature succeeds; accept only a positive safe-integer Telegram user ID.

The bot token is an argument supplied by the trusted runtime; this module does not read environment variables, log credentials, persist credentials or return derived key material. Tests use synthetic test-only tokens.

## Result and authority

A successful result is `IDENTITY_VERIFIED_PENDING_OWNER_LINK` and returns only Telegram provider, numeric subject and auth date.

It does NOT prove that the Telegram subject is the Cloud Pool owner. A separate owner-linking step must compare the verified numeric subject with an owner identity established through an authenticated Cloud Pool session. It must then persist pairing/revocation state and enforce durable replay protection.

All success and failure results preserve:
- `ownerAuthorized=false`
- `dispatch=false`
- `executionAuthorized=false`
- `credentialsIssued=false`

This module does not create sessions, task requests, approvals, leases, D1 rows or network calls.

## Reuse First decisions

- `@tma.js/init-data`: DEFER for runtime adoption. Current documented replacement is `@tma.js/init-data`; the surfaced release is `4.0.0-rc.1`, while the old `@tma.js/init-data-node` stable 2.0.8 is superseded by the migration guidance. Avoid pinning a release candidate or retired predecessor into the critical path. Re-evaluate when a stable current-major is published and compatibility tests can run.
- Web Crypto API: REUSE. It is a standard platform cryptography API available in supported Node.js and Cloudflare Worker runtimes; the pass uses HMAC-SHA-256 and constant-time cryptographic verification through `subtle.verify`.
- `oauth4webapi` 3.8.9: REUSE candidate for a separate Telegram Login OIDC pass. MIT, zero runtime dependencies, Web API runtimes, metadata discovery and Authorization Code + PKCE support. It remains NOT integrated; OIDC client credentials, redirect URI allowlist, state/nonce store and claim policy are not configured.
- `jose` 6.2.19: ADAPT candidate only if separate JWS/JWKS token verification is required outside the selected OAuth client flow. MIT and Web Crypto/edge-runtime support; not added here.

## Limits / non-goals

No Telegram network calls, bot registration, token access, OIDC callback, JWKS fetch, durable nonce/replay store, owner session linkage, D1 admission, rate-limit persistence, Bot API, dispatch or deployment. Pass 204's boolean identity fields remain synthetic fixture inputs only; production code must call this verifier and then the independent owner-linking boundary before trusting identity.
