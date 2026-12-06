# Pass 210 — Dictator architecture evaluation for Cloud Pool

Date: 2026-12-06
Status: **VERIFIED (source/documentation review); implementation NOT RUN**.

## Target and bounded scope

- Cloud Pool canonical HEAD observed: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Work branch before pass: `feat/pass207-cloud-observer-preview` @ `48f3658cbdc6f9626602967d284764bc4fbc55fe`.
- Scope: audit current Cloud Pool governance/PR/CI and evaluate TelegramMessenger/Dictator as a possible architecture source; record reuse decision and Cloud Pool integration constraints.
- Out of scope: bot creation, Telegram account pairing, Mac installation, secrets, production changes, provider dispatch and code integration.

## Reuse First

- Dictator main commit reviewed: `bb3aaa175471daebbf64483cce8b7acd8c9305e2`.
- Reviewed `docs/setup.md`, `docs/architecture.md`, `docs/usage.md`, `CONTRIBUTING.md`, repository metadata and root contents.
- Dictator repo reports `license: null` and no root LICENSE file. No source reuse is approved. The separately identified Apache-2.0 license for `third-party/agent-desktop` does not license Dictator.
- Decision: reuse/adapt architecture patterns only; build a cloud-native Telegram adapter after owner-authenticated task admission.
- No dependencies or source files copied.

## Dictator findings

- Local Telegram client ↔ signed Agent Harness over Unix socket; Harness ↔ Linux VM over vsock.
- Server/host-side policy enforcement; Allow/Ask/Never action catalogue; default read/search vs confirmation for writes; secret chats and 777000 service notifications are hard blocked.
- Model key held outside VM and inserted by proxy; constrained model/route/token/daily request limit.
- Durable session/run mappings, journal, background tasks and restart/recovery behavior.
- Optional remote bot disabled by default, owner-paired, sender-filtered and polled from Mac, not guest.
- Setup CLI/MCP has narrow setup-only authority; cannot approve pairing or loosen permissions.
- Documentation inconsistency: setup diagram says “no NIC”, while architecture says guest internet is enabled by default through NAT and can be disabled. Runtime network isolation is therefore NOT VERIFIED from the diagram alone.

## Cloud Pool application

- Web UI remains primary; Telegram is an optional channel.
- Telegram is an untrusted ingress transport, never an authority source.
- Both Web UI and Telegram must call the same authenticated admission API.
- Task envelope binds immutable owner ID, source update/message ID, idempotency key, target SHA and capability set.
- Server-side policy, approval, quotas, credential proxy and audit remain outside worker.
- No raw provider key or Telegram bot token in browser, task payload, worker environment or logs; distinct secret domains.
- Persist admission receipt, approval state, delivery cursor, idempotency and audit before acknowledging task acceptance.
- Bot must be disabled until owner auth, D1 admission, replay protection, isolation and security tests qualify.

Full decision: [ADR-0210](../architecture/adr/ADR-0210-telegram-dictator-architecture-reuse.md).

## Cloud Pool state audit

- Canonical branch `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Branch API says `protected=false` / protection disabled.
- Ruleset #26550182 reads active, PR-required, no bypass. Because direct documentation commits previously landed on canonical, effective enforcement remains **NOT VERIFIED**.
- PR #235 remains OPEN/DRAFT/UNMERGED, head `48f3658cbdc6f9626602967d284764bc4fbc55fe`; reviews 0. Feature branch diverges from canonical; do not merge.
- Exact-head check runs at that head: Pages Preview Smoke #47697424997 SUCCESS; Observer Validation #47697424988 SUCCESS; Pool Contract Validation #47697424971 SUCCESS. These are historical exact-head CI results, not tests of this documentation-only pass.
- Live preview from Pass 209: https://preview-pass209.developer-cloud-pool.pages.dev ; last verified D1-connected health says pool not running, 0 runners, owner auth false, task admission false, provider execution false, dispatch disabled.
- Owner-authenticated admission is still not implemented.
- Gemini dispatch controller remains absent on canonical; four-agent dispatch NOT RUN. No provider calls.

## Result

- Dictator is a strong architectural reference for action policies, secret proxying, owner pairing and durable background delivery.
- Dictator is not a deployable Cloud Pool dependency and its source is not licensed for reuse based on current repository metadata.
- No code/runtime/production changes, no secrets read, no Telegram credentials accessed.
- Contour A NOT ACCEPTED; Contour B BLOCKED.
- Actual engineering time: NOT MEASURED.

## Next

Resolve effective branch protection, then implement the owner-authenticated, non-dispatching D1 task-admission boundary. Telegram adapter follows only after that contract is tested.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
