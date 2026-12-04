# Pass 201 — Telegram AI ecosystem and Jarvis integration assessment (2026-12-05)

Status: VERIFIED (official-source and architecture assessment); Telegram integration NOT CONNECTED; implementation NOT RUN; Contour A NOT ACCEPTED; Contour B BLOCKED.

## Scope and frozen refs

- Canonical Cloud Pool base observed on PR #231: `Основной` @ `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Documentation branch: `docs/pass195-historical-receipt-upgrade-2026-12-03`; PR #231 was OPEN / DRAFT / UNMERGED at head `717be571656f5c7dd5a9aacbb706cca4d41a466b` before this pass.
- Pass purpose: evaluate Telegram's newly documented AI/Serverless capabilities for possible Contour A Jarvis interface; verify whether this ChatGPT/SentinelX environment has a Telegram integration; no bot creation, token handling, code, deployment or external connection.

## Official-source findings

### Telegram Serverless

Official docs: https://core.telegram.org/bots/serverless/

- Runs JavaScript modules in isolated V8 sandboxes on Telegram infrastructure; no user-managed always-on server or container.
- Includes Telegram Bot API access, outbound HTTP and per-bot SQLite-backed persistent DB.
- Supports update handlers, Mini App endpoints and static Mini App hosting; CLI flow includes `push`, `migrate`, `run`, `status`, `diff`, `pull`.
- The official documentation states that infrastructure provisioning/operations are removed, but this review did not find a numeric free quota, guaranteed unlimited usage commitment, or a complete pricing schedule. Do not label it "free without limits". Model inference, external API calls and any external compute remain separately governed/costed.
- Suitable candidate for a thin Telegram ingress/command adapter, identity gate, idempotent update receipt and small control Mini App. Not a replacement for long-running Cloud Pool executors, general-purpose VM workloads, or model inference.

### Dictator

Official product page: https://macos.telegram.org/dictator/
Official repository: https://github.com/TelegramMessenger/Dictator
Setup guide: https://github.com/TelegramMessenger/Dictator/blob/main/docs/setup.md
Architecture guide: https://github.com/TelegramMessenger/Dictator/blob/main/docs/architecture.md

- Dictator is an AI agent application/harness for Telegram for macOS, not a Telegram-hosted serverless bot.
- It runs Hermes Agent inside an isolated Linux VM on the user's Apple Silicon Mac; a signed local harness bridges the VM to Telegram for macOS.
- The model is selected separately (ChatGPT plan, OpenRouter, Anthropic, OpenAI, xAI or a local Mac model); the product is not a free foundation model.
- Its optional phone remote-control bot is a separate Bot API poller on the Mac. It is off by default; the owner pairs it through a one-time code. Only the paired account in a private chat is processed; group and other-user messages are ignored. The VM itself does not poll Telegram.
- Model credentials are kept in the Mac Keychain and injected through a proxy; the agent VM has no NIC in the documented topology. Telegram and Mac actions are mediated by explicit Allow/Ask/Never policies, with write actions asking by default.
- Requires a Mac runtime and Telegram's signed harness identity. This is incompatible with our cloud-first Jarvis requirement as a direct deployment, though selected design patterns are useful.
- GitHub repository root LICENSE lookup returned NOT_FOUND. Treat license/reuse rights as NOT VERIFIED; do not copy or vendor Dictator source. Architecture study only.

### Telegram AI ecosystem (May 7, 2026 update)

Official blog: https://telegram.org/blog/ai-bot-revolution-11-new-features

- Guest AI Bots can be mentioned by username in private/group chats; they receive only the message in which they were mentioned and replies to it.
- Bot-to-Bot Communication allows participating bots to reply to other bots in supported scenarios.
- Bot response streaming is supported.
- Chat Automation can connect a bot to a user profile with user-configured chat access.
- These are transport/platform capabilities, not model hosting or proof that any external bot is safe or free.

## ChatGPT / SentinelX integration status

- Plugin discovery query for Telegram/messaging did not surface an installed Telegram connector.
- SentinelX `list_integrations` returned `count=0`, `items=[]`. Therefore there is no saved Telegram integration in the available SentinelX operational registry.
- SentinelX's Telegram tool, when configured, is outbound notification only: it sends to a preconfigured default chat and has no inbound message handling. It is not a Jarvis conversational transport.
- No bot token was requested, viewed or stored. No Telegram message was sent. No account or chat identity was accessed.

## Reuse First / architecture decision

Decision: **ADAPT Telegram Serverless as a possible thin ingress and control-plane surface; BUILD the Jarvis/Cloud Pool adapter against our own authorization, receipt, queue and audit contracts; STUDY Dictator's isolation and owner-pairing patterns only.**

Proposed flow (design only):

1. Telegram Bot API / Serverless handler receives update.
2. Validate exact bot identity, paired Telegram user ID, private-chat policy, allowed commands and update authenticity/shape; reject groups/unknown senders by default.
3. Deduplicate `update_id` and persist a minimal, immutable inbound receipt in a durable store.
4. Submit a typed command to the Cloud Pool admission API using a service identity; never expose Gemini/provider credentials to Telegram handlers.
5. Cloud Pool applies the existing owner-only admission, policy, quota, route, executor, lease/fencing and audit contracts.
6. Return status/progress/results to the paired private chat; use streaming only where it is supported and bounded.
7. Mini App may display status and approvals but cannot become an authority bypass.

Trust boundaries:
- Telegram user ID is an external principal; pairing and owner identity need an explicit allowlist and revalidation.
- Bot token is a credential: store only in the provider's secret store; never put it in GitHub issues, logs, chat messages or D1.
- Webhook/update delivery is at-least-once in practice: require idempotency, replay protection and durable receipts.
- Telegram ingress must never dispatch a provider directly or bypass the canonical Cloud Pool controller/admission gate.
- Separate chat transport from executor authority. User confirmations for high-impact actions must be bound to exact action, task and expiry.

## Pass 201 result / boundaries

- Official docs and Dictator repository source reviewed: VERIFIED.
- Cloud Pool code/workflow/migration/dependency changes: 0.
- Local tests: NOT RUN; no implementation was attempted.
- Telegram integration registry: empty (SentinelX count 0).
- Bot created / token handled / Telegram messages sent: 0 / 0 / 0.
- Gemini/Claude dispatch: NOT RUN.
- Hosted D1 writes / deployment / merge / production changes: 0.
- Paid resource changes: 0.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Next

A later bounded implementation pass may build a Telegram adapter contract and synthetic update tests on a Draft branch, but only after the Cloud Pool controller/admission path and its security gates are established. Before live bot setup, owner must explicitly authorize the bot identity, chat allowlist and webhook/Serverless deployment. Do not use Dictator as the cloud runtime.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
