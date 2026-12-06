# Pass 217 checkpoint — Agent Browser hosted runner

Date: 2026-12-07  
Status: IMPLEMENTED IN DRAFT PR; hosted execution pending.

- Canonical default SHA: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Parent PR #236 head: `6d010ffc74b7778800dcd9ac8037da04c7b25084`.
- Branch: `feat/agent-browser-hosted-runner-smoke-2026-12-07`.
- Added isolated GitHub Actions workflow for `agent-browser@0.45.0`, Node 22 and Chrome for Testing on Ubuntu 24.04.
- Workflow supports PR smoke and manual `workflow_dispatch` URL input; no secret, cookie, authenticated profile or provider key is used.
- Static guard validates read-only permissions, pinned Actions, package pin and HTTPS/public-host restrictions.
- Runner is ephemeral: browser installation lasts only for the job. No persistent browser VM/service is created.
- Hosted installation, doctor, navigation, snapshot, artifact and exact-head CI: PENDING / NOT VERIFIED until Actions run is inspected.
- No merge, production deployment, provider/model calls, secret reads, retired worker dispatch or Contour B work.
- Contour A NOT ACCEPTED; Contour B BLOCKED.
- Report: `docs/reports/2026-12-07-pass217-agent-browser-hosted-runner.md`.
