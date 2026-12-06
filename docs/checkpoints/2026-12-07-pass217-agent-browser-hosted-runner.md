# Pass 217 checkpoint — Agent Browser hosted runner

Date: 2026-12-07  
Status: VERIFIED hosted-runner installation and smoke; PR OPEN/DRAFT/UNMERGED; persistent service NOT CREATED.

- Canonical default SHA: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Parent PR #236 head: `6d010ffc74b7778800dcd9ac8037da04c7b25084`.
- Branch: `feat/agent-browser-hosted-runner-smoke-2026-12-07`.
- Added isolated GitHub Actions workflow for `agent-browser@0.45.0`, Node 22 and Chrome for Testing on Ubuntu 24.04.
- Workflow supports PR smoke and manual `workflow_dispatch` URL input; no secret, cookie, authenticated profile or provider key is used.
- Static guard validates read-only permissions, pinned Actions, package pin and HTTPS/public-host restrictions.
- Runner is ephemeral: browser installation lasts only for the job. No persistent browser VM/service is created.
- Exact PR head: `6ebde6cd4604f419162e7b7ae8f80e05d6e551dc`.
- Pool Contract Validation run `47708389908`, job `146268108460`: SUCCESS.
- Agent Browser run `47708390002`, job `146268109010`: SUCCESS.
- Node.js 22.23.5; Agent Browser 0.45.0; Chrome for Testing 158.0.8127.107.
- Doctor: 8 pass / 1 warning / 0 fail; warning is optional ffmpeg for recording. Headless launch and public page navigation passed.
- Opened `https://agent-browser.dev/`; inspected a 14,190-byte accessibility snapshot. Artifact ID `16012800373`, SHA-256 `dfcf2440757919ac1ac2c320e0d25c4b0eca27f939ce665e08ca94da4ce88abc`, 1-day retention.
- Initial static-contract failure from duplicate binding corrected in final head; final exact-head CI passed.
- No merge, production deployment, provider/model calls, secret reads, retired worker dispatch or Contour B work.
- Contour A NOT ACCEPTED; Contour B BLOCKED.
- Report: `docs/reports/2026-12-07-pass217-agent-browser-hosted-runner.md`.

- Manual workflow_dispatch is defined but only becomes available after the PR chain is merged into the default branch.
