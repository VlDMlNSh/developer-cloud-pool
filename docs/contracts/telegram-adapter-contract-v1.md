# Telegram Adapter Contract v1 — Pass 203

Status: TEST SPECIFICATION / SYNTHETIC FIXTURES ONLY. No live bot, credential, deployment or dispatch.

## Trust boundary

Telegram is an untrusted ingress and presentation channel. It is not an authority issuer, task ledger, executor, model router or quota authority. The standalone Jarvis Web Console remains the primary operational UI. A Telegram Mini App may reuse its frontend/API but cannot replace it.

## Request lifecycle

1. Validate the expected bot identity and allowed update type.
2. Require a private chat and exact numeric Telegram sender/chat IDs bound through a one-time pairing initiated by an authenticated Cloud Pool owner session.
3. Validate payload type, byte size, freshness and allowed operation.
4. Deduplicate update_id and persist an append-only source receipt before creating a pending request.
5. Submit a typed pending request to the Cloud Pool API. A Telegram adapter may not set dispatch or execution authorization fields.
6. On timeout or ambiguous acknowledgement, query by stable idempotency key; never blindly create a second task.
7. Return request/task reference and web-console deep link. Detailed approval and privileged configuration stay in the authenticated web console.

## Identity contracts

- Bot API: validate bot identity, private chat, sender numeric ID, pairing state and update_id. Usernames and display names are never authority.
- Mini App: verify raw initData signature and auth_date server-side. Never trust initDataUnsafe or browser-provided identity fields.
- Telegram Login OIDC: validate signature/JWKS, issuer, audience, expiry, state, nonce, PKCE and subject. Link only to an already-authenticated owner account.
- Pairing and unlink/revocation must be one-time, auditable and replay resistant.

## Payload and abuse controls

- Explicit update-type allowlist; reject unsupported message/media types.
- Bounded text/file size, content-type validation, timeout and rate limits.
- Treat text, media, transcripts, URLs and all external bot replies as untrusted data.
- Business messages may not be forwarded to third-party providers without explicit, purpose-specific user authorization.
- Bot-to-bot calls require explicit bot allowlists, correlation IDs, idempotency, depth cap, rate limits and timeouts.
- No personal MTProto session, account OTP, bot token, provider key or Cloud Pool credential is accepted as payload.

## Cloud Pool authority invariants

- Adapter output is a typed pending request, never a dispatch instruction.
- dispatch=false; executionAuthorized=false; credentialsIssued=false for every fixture and every adapter response.
- Only the canonical Cloud Pool admission/controller chain may authorize execution after its own governance, quota, route, lease and audit gates pass.
- If admission is absent, blocked, ambiguous or unavailable, fail closed and preserve a reconcilable pending receipt.
- Cloud Pool D1 is the source of truth for tasks, approvals, quota, leases and audit. Telegram-side SQLite is adapter-local state only.

## Fixture catalogue

See fixtures/telegram-updates.v1.json for 16 synthetic positive/negative vectors. Positive owner ingress is expected to produce PENDING_REQUEST_ONLY, not dispatch. Every case explicitly asserts dispatch=false and executionAuthorized=false.

## Reuse First

- Prefer native Telegram Bot API, Mini Apps and Login/OIDC contracts; avoid a personal MTProto client for the core use case.
- Serverless remains a conditional thin-ingress/Mini-App host pending quota, secret lifecycle and terms qualification.
- Existing Hono prototype remains the self-hosted gateway candidate; grammY is conditional only if a concrete Bot API framework gap is demonstrated.
- No dependencies added in this pass.

## Verification

Fixtures are specification data, not executable tests. Local test execution: NOT RUN. Next implementation slice must add executable tests against a pure adapter-validation module and prove every negative vector fails closed. No real Telegram API calls or tokens.

Contour A remains BLOCKED / NOT ACCEPTED; Contour B remains BLOCKED.