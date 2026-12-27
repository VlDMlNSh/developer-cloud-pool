# PASS385 checkpoint — GitHub-hosted runner-only executor baseline
Date: 2026-12-27

- Owner clarified: all initial executors run on ephemeral GitHub-hosted Actions runners. No extra physical hardware, persistent SentinelX host or local GPU is required.
- Persistent SentinelX host is NOT a blocker for Gemini/Aider/mini-SWE-agent/OpenHands/Goose/Claude runner-based execution.
- Canonical Cloud Pool SHA remains `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`; Supervisor is heartbeat-only; legacy Worker is retired/fail-closed.
- D1 proof PR #257 is reusable source material but is based on stale SHA `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`. Current-base port + fresh exact-head D1/Pool Contract CI required.
- MediaHub Gemini controller already launches three Gemini CLI child workflows on GitHub Actions runners, but is bound to MediaHub Issue #301, not Cloud Pool Issue #96.
- No current Cloud Pool task dispatch, no live provider call, no production mutation in PASS385.
- Next: clean-base D1 port; add GitHub-hosted runner executor envelope and MediaHub Gemini bridge; implement result callback/idempotent D1 reconciliation; then one gated Gemini canary.
- Contour A NOT ACCEPTED; Contour B BLOCKED.

Report: docs/reports/2026-12-27-pass385-github-hosted-runner-only-execution.md
Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
