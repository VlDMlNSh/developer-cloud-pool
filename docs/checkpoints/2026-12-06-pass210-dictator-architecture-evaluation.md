# Pass 210 checkpoint — Dictator architecture evaluation

Date: 2026-12-06
Status: source review VERIFIED; implementation NOT RUN. Contour A NOT ACCEPTED; Contour B BLOCKED.

## Source and reuse decision
- Dictator: https://github.com/TelegramMessenger/Dictator
- Reviewed main SHA: `bb3aaa175471daebbf64483cce8b7acd8c9305e2`.
- Reviewed setup, architecture, usage and contributing documentation.
- Repository API reports no declared license (`license: null`); root listing has no LICENSE. No Dictator code/binary reuse.
- Adapt architectural patterns only: action allow/ask/deny policies, host-side secret proxy, owner pairing, untrusted task envelopes, durable run/session state, audit journal, retryable background delivery.
- Dictator docs conflict on VM networking (“no NIC” diagram vs NAT internet enabled by default in architecture). Actual runtime isolation is NOT VERIFIED from diagram alone.

## Cloud Pool state
- Canonical `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Work branch `feat/pass207-cloud-observer-preview` before pass: `48f3658cbdc6f9626602967d284764bc4fbc55fe`.
- PR #235 OPEN/DRAFT/UNMERGED; reviews 0; feature branch diverged. No merge.
- Branch API protection disabled, ruleset #26550182 claims active PR-required/no-bypass; effective governance NOT VERIFIED.
- Exact-head CI at prior head: 3/3 workflows SUCCESS. No new code tests run for this documentation-only pass.
- Preview: https://preview-pass209.developer-cloud-pool.pages.dev (last verified Pass 209); D1 connected but pool not running, 0 runners, auth/admission/provider execution false, dispatch disabled.
- Gemini controller absent from canonical; dispatch NOT RUN.

## Decision
- Web UI remains primary. Telegram is optional, untrusted ingress only.
- Same authenticated task-admission API for Web and Telegram.
- Owner immutable ID + source update ID + idempotency + immutable target SHA + capability set in each task envelope.
- Policy/approval/quota/audit enforced server-side; provider credentials never enter task payloads or worker logs.
- Telegram token separate from model credentials. Bot disabled until auth, admission, replay, isolation and audit gates pass.
- No Telegram bot/token, account pairing, Mac install, provider call or production change in this pass.

## Next
Resolve effective GitHub ruleset enforcement. Then implement authenticated, non-dispatching D1 admission with replay protection and append-only audit. Telegram integration only after that boundary qualifies.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
