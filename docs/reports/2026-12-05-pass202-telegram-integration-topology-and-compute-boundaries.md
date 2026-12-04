# Pass 202 — Telegram integration topology and compute boundaries (2026-12-05)

Status: VERIFIED (official-source and repository assessment); implementation NOT RUN; Telegram NOT CONNECTED; Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.

## 1. Frozen scope and repository evidence

User direction: evaluate the full Telegram integration surface while preserving the independent Jarvis web interface; assess whether Telegram users, bots and bot federation increase convenience or actual compute.

- Repository: https://github.com/VlDMlNSh/developer-cloud-pool
- Canonical branch: Основной. Latest canonical commit observed in repository commit search: 34e8c055d20874966382a9de1b0c4ed341a667d2.
- Documentation branch: docs/pass195-historical-receipt-upgrade-2026-12-03.
- PR #231 pre-pass head: 6596f7c826d5783af1749944df825fdc4d065e32; OPEN / DRAFT / UNMERGED.
- Context Window pre-pass blob: c7568fdccfde09d62f8671e35773ae87c3efb842.
- PR #231 exact-head runs: 0; combined statuses: 0; reviews: 0; inline review threads: 0. Required CI/review NOT VERIFIED.
- Issues #22 (web console), #94 (four-agent supplementary execution), #96 (owner-only /next admission) remain OPEN.
- Canonical Cloud Pool files .github/workflows/next-event-controller.yml and .github/workflows/gemini-batch-dispatch-controller.yml are NOT FOUND on Основной.
- PR #25 Hono web-console prototype: OPEN / DRAFT / UNMERGED, head 8f0c0c57cf24d476a27d456e80ffd1d8ced7ab85. Protected reads return 503; mutations return 405; OAuth/session NOT IMPLEMENTED; deployment NOT RUN; Cloudflare Free entitlement NOT VERIFIED.
- PR #30 oauth4webapi proof: OPEN / DRAFT / UNMERGED, head ad9f9ac598a2414b5209b6923094b16be64630ae. This is synthetic-only protocol compatibility, not live OAuth or a deployed session system.

No production action, bot creation, token handling, API call, deployment, dispatch or code change is authorized or performed by this pass.

## 2. Architecture decision

Telegram must be an optional Experience / Ingress plane. It must not become the Jarvis control plane, the canonical task ledger, the only UI, or an executor by itself.

Target topology:

1. Primary Experience: standalone responsive Jarvis Web Console for desktop and mobile browsers. It remains independently reachable if Telegram is unavailable.
2. Secondary Experience: Telegram Bot chat for conversational intake, progress, results, notifications and deep links.
3. Embedded Experience: Telegram Mini App, reusing the same UI components and Cloud Pool API as the web console.
4. Identity bridge: Telegram Login OIDC or verified Mini App initData can link a Telegram identity to an existing authenticated owner account. Telegram identity alone never creates repository-owner or execution authority.
5. Ingress adapter: Bot API / Serverless / Hono validates bot, user, chat, pairing, payload and update identity, then creates only a typed pending request.
6. Authority / execution: Cloud Pool admission, D1 ledger, Supervisor, leases/fencing, model router, quota ledger and audit stay authoritative. No Telegram-originated request dispatches while the canonical controller/admission gates are BLOCKED.

The web interface and Telegram should share product API and frontend components, but not share browser sessions or trust assumptions. The web console is the primary operational workspace; Mini App is a convenient compact view and Telegram chat is the conversational surface.

## 3. Full Telegram option matrix

### A. Bot API — first future integration (ADAPT)

Recommended initial route: one bot, private-chat-only, owner-paired.

Supported UX: commands, ordinary text, voice/file/media inputs, keyboards, streaming replies, task progress and results. Telegram documents commands, keyboards, Mini Apps, streaming replies, threaded conversations and AI-agent use cases.

Required ingress contract:
- Numeric Telegram user ID and private chat ID allowlists; never authorize by username or display name.
- Pairing requires a short-lived single-use challenge initiated from an already-authenticated Cloud Pool web session.
- Validate expected bot identity, update type, sender, chat, payload bounds and timestamps.
- Treat update_id as an idempotency key and write a durable source receipt before changing task state.
- Apply request/file size limits, rate limits, timeout, replay protection and safe media validation.
- Treat every message, file, transcript, URL and bot reply as untrusted input.
- The bot token is only a secret in an approved secret store. Never put it in a message, prompt, repository, Mini App URL, browser bundle, log or artifact.
- Until the trusted Cloud Pool admission controller is qualified, commands can create pending task drafts and read status only; they cannot dispatch, change repository state or bypass Issue #96.

### B. Telegram Serverless — thin ingress / Mini App hosting candidate (ADAPT CONDITIONALLY)

Current official documentation describes:
- On-demand JavaScript modules in isolated V8 sandboxes on Telegram infrastructure.
- Bot API access and outbound HTTP from handlers.
- A persistent SQLite-backed database per bot.
- Hosted Mini App static frontends and serverless endpoints.
- Endpoint context containing platform-verified Mini App initData and user identity.
- Endpoints can access secrets for calls to outside services.

This materially improves the candidate status compared with the initial Pass 201 review: the current docs explicitly show endpoint handlers calling outside services with secrets. However, the exact secret lifecycle, storage, scopes, rotation, access policy and export/recovery model were not independently verified in this pass.

Serverless is a strong candidate for a thin event handler and Mini App frontend. It is not proven as a durable long-running worker, general-purpose runner or GPU/model inference pool.

Open gates:
- Numeric compute, database and request quotas; throttling; retention; availability/SLA; pricing boundaries and unlimited-free status are NOT VERIFIED.
- Exact runtime secret injection and isolation contract needs verification before any Cloud Pool service credential is introduced.
- Bot Platform Developer Terms §2 describe third-party apps as hosted on developers' own servers, while Serverless docs describe Telegram-hosted execution. The applicability/compatibility of the new Serverless runtime with those terms is NOT VERIFIED; obtain a clear platform interpretation before deployment.
- Telegram-hosted SQLite can hold small adapter state only. It is not the canonical Cloud Pool admission/task/quota/lease/audit ledger.

Decision: preserve Serverless as an implementation candidate. Do not deploy or assume free unlimited capacity.

### C. Mini Apps — shared compact dashboard (ADAPT)

Use a single responsive frontend codebase with a shared Experience API:
- Standalone web console runs independently in a desktop/mobile browser.
- Telegram Mini App opens a compact view of tasks, worker status, model route/quota status, artifacts and audit.
- Use the same backend endpoints and access-control rules.
- Sensitive settings, account linking and high-risk approvals remain in the standalone authenticated web console until the Telegram approval contract is separately qualified.

Security requirements:
- Validate raw Telegram.WebApp.initData on the server, including signature and auth_date freshness.
- Never trust initDataUnsafe.
- Bind verified numeric Telegram identity to the current Cloud Pool owner via one-time challenge; never use a username or start parameter as authority.
- Platform-provided verified ctx.initData in Serverless can be consumed server-side, but the handler still has to check account pairing, request scope and replay.

### D. Telegram Login OIDC — account linking (ADAPT CANDIDATE)

Telegram Login supports OpenID Connect Authorization Code Flow with PKCE, pre-registered allowed origins and callback URLs, and server-side ID-token validation.

Preferred flow:
1. Owner signs in to the existing Jarvis web console.
2. Owner chooses “Link Telegram”.
3. Backend creates a one-time state/nonce and PKCE challenge.
4. Telegram Login returns an ID token.
5. Backend validates signature/JWKS, issuer, audience, expiry, nonce and subject.
6. Store the Telegram numeric subject bound to the existing owner identity; provide unlink/revocation and audit.

Telegram Login is an identity-linking convenience, not root authority. Do not request phone-number scope unless a concrete feature requires it.

### E. Telegram Business Bots — business chat automation (DEFER)

Business bots can be granted rights for selected private chats, including reading, replying and deleting messages. This is a high-sensitivity data boundary, not merely another bot command.

Telegram Developer Terms §5.4 requires clear disclosure of bot behavior, data retention and purpose, use only for the business chatbot service, and authorization before disclosing Business messages/files to third-party APIs. Do not enable Business access in the first Jarvis integration. Revisit only for a narrowly scoped use case with explicit permission and model-provider disclosure.

### F. Bot-to-Bot Communication — external agent federation (DEFER / EXPERIMENTAL)

Official Bot API features allow bot-to-bot communication in specific contexts:
- In groups: command-addressed messages or direct replies; broader bot-message visibility depends on Bot-to-Bot mode, admin rights and privacy settings.
- In private chats: both sending and receiving bots must enable Bot-to-Bot Communication Mode.
- Business account paths have their own rights and mode requirements.

Telegram explicitly warns that bot-to-bot loops can cause continuous activity and requires deduplication, rate limits, maximum interaction depth and timeouts.

Potential later use: delegate a typed bounded request to an independently reviewed specialist bot (for example translation, lookup or an external service), then treat its response as untrusted tool output. The bot must not receive Cloud Pool secrets, repository write credentials or dispatch authority.

This adds access to other services, not general compute capacity.

### G. Guest Bots — on-demand specialist tools (DEFER)

A guest bot can be mentioned or replied to in a supported chat and receives only the relevant summoned context; it does not gain full chat history or participant list. Telegram documents up to three guest bots in one message.

Potential benefit: quick specialist tools on selected messages. This is not a persistent agent scheduler or a trusted engineering worker.

### H. Managed Bots — future bot fleet lifecycle (DEFER)

Telegram Bot Management Mode lets a manager bot create and manage bots, retrieve managed-bot tokens, replace/revoke them and adjust access settings.

Potential future use: create user-scoped product bots. Not suitable as a shortcut for creating four engineering agents. It expands token lifecycle and permission complexity but creates no model or compute capacity. Do not enable before token custody, owner isolation, revocation and audit are qualified.

### I. MTProto / TDLib personal Telegram user session — NOT SELECTED FOR CORE

A full Telegram client built on MTProto/TDLib is technically different from Bot API: depending on granted session authority, it can act as a user and access user-level chat data.

It does not add CPU/GPU. It is not needed for the intended experience because a private Bot API chat, Mini App and Telegram Login cover the interaction and linking use cases.

Do not store a personal Telegram session, OTP/login code or session database in Cloud Pool, Serverless or a remote worker. Do not ingest unrelated personal history. Any later user-client integration requires a separate narrow read-only purpose, explicit consent, threat model and review of Telegram API Terms. Bot Developer Terms also prohibit scraping/aggregating Telegram content to build AI datasets; use content voluntarily submitted directly to the bot only with clear purpose disclosure and explicit, active, revocable consent.

### J. Dictator — architecture reference only

Dictator is an official macOS app/harness running Hermes Agent in an isolated Linux VM on a Mac and connecting it to Telegram for macOS; a paired bot can provide phone interaction. It is useful to study VM isolation, scoped permissions and an agent UX. It is not a cloud-first Cloud Pool executor or free remote GPU service. Pass 201 found the root LICENSE lookup NOT FOUND; reuse rights remain NOT VERIFIED.

## 4. Convenience versus actual compute

Keep these categories separate:

- Bot API, Telegram Login, Mini Apps and personal Telegram accounts are identity, UX and transport.
- Guest Bots, Business Bots and Bot-to-Bot can expose bounded external services/tools, each with its own provider, runtime, policy, availability and quota.
- Serverless adds on-demand event handling and a small per-bot database. No reviewed source qualifies it as a persistent runner or GPU inference service.
- Dictator runs an isolated agent VM on a Mac; it moves work to a Mac and does not add cloud compute to Jarvis.
- Actual compute capacity comes from qualified Cloud Pool runners or independently qualified model/inference endpoints. Each must have account/quota-domain identity, allowed model, rate/concurrency/token limits, evidence of free entitlement and paid-fallback denial.

Therefore: linking the user's Telegram account improves convenience and user reach, not processing power. Federation may increase available capabilities, but each external service contributes its own separately bounded service, not pooled CPU/GPU.

## 5. Reuse First

| Component | Evidence | Decision |
|---|---|---|
| Native Telegram Bot API / Mini Apps / Login / Serverless | Official platform documentation; feature availability can change by region/client/terms | Prefer native interfaces; qualify limits and terms |
| Hono | MIT; multi-runtime framework; already used by the Cloud Pool PR #25 prototype | Reuse existing prototype as self-hosted adapter/gateway candidate; no redeployment yet |
| grammY | MIT; active Bot API framework; latest observed release v1.46.0 | Conditional adapter if a custom webhook runtime needs it; no package installed |
| Telegram Serverless SDK | Official first-party runtime; enough for basic handlers/endpoints | Prefer native SDK on Serverless rather than layering an extra framework without a proven need |
| TDLib | Official client library; Boost Software License | Not selected for core because personal user session is unnecessary/high privilege |
| Dictator | Official source; root license not verified | Study isolation patterns only; no code reuse |

No package, third-party source code or dependency was added.

## 6. Web console remains mandatory and primary

The standalone web console is the main operational workspace for desktop and mobile:
- Owner identity, session and audit.
- Queue/task list, executor state and logs.
- Model routing, quota visibility and capability status.
- Artifacts, approvals, configuration and recovery.
- Telegram account linking/revocation.

Telegram is a companion:
- Bot chat for conversational intake, status, notifications and summaries.
- Mini App for the compact version of the shared dashboard.
- Deep links from Telegram into the web console for detailed work and privileged settings.

PR #25 is not yet a working authenticated product: OAuth/session is unimplemented, protected routes fail closed, and deployment/free entitlement remain unverified. PR #30 is only a synthetic OAuth library test. This does not reduce the web UI requirement; it reinforces that web authentication and API need to be qualified as part of Contour A.

## 7. Typed request flow

Telegram update → validate bot identity/update → verify numeric Telegram sender and private chat → verify owner pairing → validate request/payload → deduplicate update_id and persist source receipt → create typed pending request in Cloud Pool → return task/request reference and web-console deep link.

The pending request remains non-dispatching. Only the independently qualified Cloud Pool controller and canonical admission chain may turn a request into an executable task. All task state, approval, lease, quota and audit data remain in Cloud Pool D1; Telegram SQLite stores only adapter-local state.

## 8. Security and compliance invariants

1. No bot token, API ID/hash, OIDC client secret, personal user session, OTP, provider key or Cloud Pool bearer credential in chat, code, URL, frontend bundle, logs or artifacts.
2. No scraping or bulk ingestion of personal chats, groups, channels, contacts or unrelated Telegram history.
3. Use only message/file content directly submitted to the bot for the stated service and after clear, explicit, active, revocable consent.
4. Verify Mini App initData, signature and freshness; never trust initDataUnsafe.
5. Bind verified Telegram identity to an existing owner using a one-time challenge.
6. Enforce owner/private-chat allowlist, update replay receipt, payload and file limits, rate limits, timeouts and bot-to-bot depth/loop limits.
7. External bot replies are untrusted; never pass secrets, privileged commands or executor authority.
8. All execution authority remains in Cloud Pool admission, Supervisor, leases/fencing and route/quota policies.
9. Business, Managed Bots, Guest and Bot-to-Bot features remain disabled until separately scoped/reviewed.
10. Contour B remains blocked.

## 9. Next bounded implementation pass

Prepare a no-secret, test-only Telegram adapter contract and synthetic update fixtures. It should cover:
- correct owner/pairing and wrong user/chat;
- replay, duplicate, out-of-order and malformed updates;
- invalid, expired or forged Mini App initData;
- OIDC state, nonce, audience and signature failure;
- unsupported / oversized media;
- Business update without declared rights or third-party data consent;
- bot-to-bot loop, excess depth and rate-limit;
- external bot response tampering;
- Cloud Pool API outage / ambiguous acknowledgement;
- invariant: Telegram request cannot set dispatch=true or executionAuthorized=true.

No real bot, BotFather token, personal account session, external provider call, task dispatch, hosted D1 write, deployment or production change in that pass until the controller/API boundary and gates have been established.

## 10. Sources reviewed (2026-12-05)

Official Telegram:
- Serverless: https://core.telegram.org/bots/serverless/
- Bot features / AI agents / Guest / Managed / Business / Bot-to-Bot: https://core.telegram.org/bots/features
- Mini Apps and initData validation: https://core.telegram.org/bots/webapps
- Telegram Login OIDC: https://core.telegram.org/bots/telegram-login
- Bot Platform Developer Terms: https://telegram.org/tos/bot-developers
- Telegram API Terms: https://core.telegram.org/api/terms
- TDLib: https://core.telegram.org/tdlib
- Dictator: https://github.com/TelegramMessenger/Dictator and https://macos.telegram.org/dictator/

Reuse:
- Hono: https://github.com/honojs/hono
- grammY releases: https://github.com/grammyjs/grammY/releases

## 11. Metrics and evidence

- Official-source, repository and architecture review: VERIFIED.
- Report and checkpoint: created and read back (after commit verification).
- Context Window: updated on docs branch (after read-back).
- Code/workflow/migration/dependency changes: 0.
- Telegram integrations/bots created: 0.
- Tokens, login codes and personal sessions handled: 0.
- Telegram messages sent/received: 0.
- Provider calls: 0.
- Gemini/Claude dispatch: NOT RUN.
- Hosted D1 writes: 0.
- Deployments, merges, production mutations, paid resource changes: 0.
- Local tests: NOT RUN (documentation-only pass).
- Exact-head CI / independent review: NOT VERIFIED if no run/review appears after final doc update.
- Actual time spent: not measured.

Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.
