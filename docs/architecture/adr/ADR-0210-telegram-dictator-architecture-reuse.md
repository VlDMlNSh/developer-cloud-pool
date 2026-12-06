# ADR-0210 — Telegram channel and agent isolation patterns from Dictator

Date: 2026-12-06
Status: **ACCEPTED AS ARCHITECTURAL INPUT ONLY**. No Dictator code or binary is adopted.

## Context and source audit

Reviewed the public TelegramMessenger/Dictator repository and its current documentation:
- Repository: https://github.com/TelegramMessenger/Dictator
- Observed main commit: `bb3aaa175471daebbf64483cce8b7acd8c9305e2` (2026-12-06)
- `docs/setup.md`, `docs/architecture.md`, `docs/usage.md`, `CONTRIBUTING.md`.
- Repository metadata reports no declared license (`license: null`); the root listing has no LICENSE file. Therefore source-code reuse is not approved. Dictator's own documentation identifies its bundled `third-party/agent-desktop` as Apache-2.0, but that license does not license Dictator itself.
- The project is actively changing; its current docs and main commit are time-sensitive. No Dictator build or runtime was executed in this pass.

## Findings verified from source

1. Telegram for macOS AI Assistant talks to Agent Harness over a local Unix socket; the Harness connects to the Linux guest over vsock.
2. Telegram actions are catalogued and policy checked. Default read/search permissions differ from write actions, which require confirmation. Secret chats and service notifications (777000) are unavailable by hard rule.
3. The model key is held by the host-side app and inserted by a proxy; it is not placed in the guest VM. The proxy also constrains routes/models, token limits and daily request limits.
4. The agent can run background tasks; task/session identifiers and ordered state are persisted, with activity journaling and restart/recovery behavior.
5. The optional remote Telegram bot is disabled by default, pairs one owner account, filters other senders, and polls the Bot API from the Mac rather than from the guest.
6. Dictator's setup CLI/MCP is intentionally narrow: it cannot approve Telegram pairing, read/act on messages, loosen permissions or change an established provider.
7. Documentation contains a network-isolation inconsistency: the setup diagram labels the VM “no NIC”, while architecture documentation says internet access is enabled by default through NAT and can be disabled. Do not treat the diagram as proof of default network isolation; verify the actual runtime/configuration before relying on it.

## Reuse First decision

| Candidate | Decision | Reason |
|---|---|---|
| Dictator source/binaries | **DO NOT REUSE** | No repository license declared; also tied to Telegram macOS and its build/submodule environment. |
| Dictator architecture | **ADAPT AS DESIGN INPUT** | Useful patterns for policy separation, host-side credential proxy, owner pairing, action catalogues, journaling and background task delivery. |
| Cloud Pool implementation | **BUILD CLOUD-NATIVE** | Must work without a Mac, use our own authenticated Web UI as primary surface, and keep Telegram as an optional transport adapter. |

No dependencies, copied source, submodules, binaries, or third-party secrets were added.

## Cloud Pool decisions

1. Web UI remains the primary control surface. Telegram is an optional channel, not an authority source.
2. Telegram ingress may create a task request only after independent owner authentication/pairing. Telegram username/display name is not an identity proof.
3. Each message becomes an untrusted, bounded task envelope bound to owner ID, source message/update ID, target repository/ref/SHA, idempotency key and requested capability set.
4. Channel adapters cannot dispatch providers or execute tools directly. They call the same authenticated admission API as the Web UI.
5. The policy engine remains server-side and outside workers. Default policy is read-only; write/dispatch actions require explicit approval; denied actions are terminal and audited.
6. Provider credentials remain in a server-side secret boundary. Workers receive only narrowly scoped short-lived capability handles or proxy access; raw provider keys must never enter task payloads, Telegram, browser code, logs or worker artifacts.
7. Telegram bot token is a separate channel credential, not a model/provider credential. It must be isolated, rotated/revoked independently, and never shared with a worker task.
8. Persist task state, approval decisions, delivery cursor, idempotency receipt and audit events before acknowledging durable admission. Background completion delivery is retryable and idempotent.
9. Keep secret chats and service notifications out of scope. Never ingest login codes or private/secret chat content.
10. No Telegram bot creation, token request, webhook/polling setup, model/provider dispatch, or production mutation is authorized by this ADR.

## Implementation order / gates

- First complete effective GitHub governance verification and authenticated Web UI owner session.
- Then implement D1-backed, non-dispatching task admission with replay protection and append-only audit.
- Then add Telegram as a thin adapter using the same owner/session and admission controls.
- Only after admission, quota, worker isolation, provider proxy, recovery and audit tests pass may a separate reviewed change enable bounded execution.
- Telegram integration does not relax Contour A acceptance criteria. Contour B remains blocked.

## Evidence and limitations

- Public source docs: setup, architecture, usage and contributing guides linked above.
- License metadata: GitHub repository API reports `license: null`; no root LICENSE file appears in the repository listing.
- No Dictator binary was installed, no Mac was provisioned, and no Telegram account/token was accessed.
