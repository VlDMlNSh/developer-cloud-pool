# Pass 202 checkpoint — Telegram integration topology and compute boundaries (2026-12-05)

Status: VERIFIED (official-source and repository assessment); implementation NOT RUN; Telegram NOT CONNECTED; Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.

## Refs and governance
- Canonical Основной latest commit observed: 34e8c055d20874966382a9de1b0c4ed341a667d2.
- Docs branch: docs/pass195-historical-receipt-upgrade-2026-12-03.
- PR #231 pre-pass head 6596f7c826d5783af1749944df825fdc4d065e32; OPEN/DRAFT/UNMERGED.
- PR #231 pre-pass runs 0, statuses 0, reviews 0, threads 0; required checks NOT VERIFIED.
- Issues #22, #94 and #96 remain OPEN. Canonical next-event-controller.yml and gemini-batch-dispatch-controller.yml are absent.
- PR #25 Hono console prototype OPEN/DRAFT/UNMERGED; OAuth not implemented, protected reads 503, mutations 405, no deployment.
- PR #30 synthetic OAuth compatibility proof only; no live auth.

## Architecture decision
- Standalone responsive Jarvis Web Console remains the primary Experience and operations surface.
- Telegram is secondary chat, notification and deep-link interface.
- Telegram Mini App reuses the same frontend/API; it does not replace the web console or create a second backend.
- Bot API private chat is first eventual ingress path; exact numeric owner user/chat allowlist and one-time account pairing.
- Telegram Login OIDC or validated Mini App initData links identity but does not grant root/dispatch authority.
- Telegram Serverless is a candidate thin V8 ingress/Mini App host. It has per-bot SQLite and docs now show endpoint calls to external services with secrets; exact secret lifecycle/scopes still NOT VERIFIED. Numeric quotas/SLA/pricing and unlimited-free status NOT VERIFIED. Serverless remains unqualified as an executor/model/GPU host.
- Potential Telegram Serverless / Bot Developer Terms §2 compatibility is NOT VERIFIED; legal/platform review before deployment.
- Hono MIT existing PR #25 is self-hosted gateway candidate; grammY MIT latest observed v1.46.0 conditional only; no package adopted.
- Bot-to-Bot / Guest / Business / Managed bots are optional later integrations, not compute. Business use requires clear scope, retention and explicit permission before third-party APIs.
- MTProto/TDLib personal session not selected; Dictator architecture study only.
- Personal Telegram account improves access/convenience, not compute. External bots add bounded capabilities/services; real CPU/GPU comes from qualified Cloud Pool runners and separate quota-qualified model routes.

## Security
- No bot tokens, API IDs/hashes, OIDC secrets, personal sessions, OTPs or provider keys in chat/repo/frontend/logs.
- No unrelated history scraping or bulk collection. Use only directly submitted content after clear explicit revocable consent.
- Validate initData signature/auth_date; never trust initDataUnsafe.
- One-time pairing binds Telegram subject to pre-existing Cloud Pool owner.
- Durable update_id replay receipt, payload limits, rate/depth/timeouts.
- All incoming Telegram requests create pending typed requests only; dispatch/execution remain controlled by canonical Cloud Pool controller.
- D1 remains task/approval/lease/quota/audit authority. Telegram SQLite is adapter state only.

## Next
Create synthetic no-secret Telegram adapter contract/fixtures covering pairing, forged/stale auth, replay, invalid update/media, business rights, bot-to-bot loops, external bot tampering and Cloud Pool API ambiguous response. Assert dispatch=false and executionAuthorized=false. No real bot, token, personal session, provider call, hosted D1, dispatch or deployment.

## Metrics
- Docs only; runtime/code/workflow/migration/dependency change 0.
- Telegram connections/bots/tokens/messages 0.
- Provider calls, dispatch, hosted D1, deployment, merge and paid resources 0.
- Local tests NOT RUN. Actual time not measured.
Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
