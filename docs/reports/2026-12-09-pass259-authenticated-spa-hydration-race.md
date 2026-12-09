# Pass 259 — authenticated SPA hydration race isolation (2026-12-09)

## Scope and target

- Contour A only; no Contour B work.
- Validation target before this pass: `68e8e4a890b7defcd16890d8b2cfddb32a7a00fc`.
- One bounded change: make the authenticated browser E2E wait for a rendered React shell before snapshotting after reload.
- Do not change runtime source, authentication policy, Origin/Fetch Metadata rules, CSP, secrets, or deployment configuration.

## Evidence reviewed

- Run [48399990966](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48399990966) FAILED at browser E2E after static/typecheck, Workers runtime, Node contracts, production build, and Agent Browser installation all passed.
- Artifact [16331803570](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48399990966/artifacts/16331803570), SHA-256 `f0b40734abecff5d06a3a4300e57e1ab6f8b5d86f6c979b2b34037befd4e736c`.
- The synthetic owner seed and cookie session-check returned 204. Authenticated initial history GET returned 200, `application/json`, body length 2, JSON shape `array` (empty `[]`). This is the expected empty-history shape; malformed history payload is not supported by the evidence.
- Browser snapshot immediately after `DOMContentLoaded` was empty, while the same run's subsequent DOM diagnostic showed the full authenticated Jarvis shell and composer. This is consistent with an assertion/hydration race, not proof of a runtime application defect.
- HTTPS page and Agent HTTP address were both HTTPS; no CSP error was captured. Existing Worker route telemetry showed same-origin history GET 200.

## Reuse First

- Retained existing Agent Browser 0.45.0 and Cloudflare Agents / `@cloudflare/ai-chat` stack; no dependencies added.
- Official Cloudflare Agents/AI Chat documentation and package compatibility had been reviewed in Pass 258. No SDK replacement or workaround was justified by this evidence.

## Change

- Commit [7a02b70fc68a5f05ffae02375e6d97b2e178b76a](https://github.com/VlDMlNSh/developer-cloud-pool/commit/7a02b70fc68a5f05ffae02375e6d97b2e178b76a) changes only `.github/workflows/jarvis-browser-e2e.yml`.
- After authenticated reload and `domcontentloaded`, the browser now waits up to 20 seconds for the welcome heading `What should we work on?` before taking the shell snapshot.
- This is a test synchronization change only; no production runtime source changed.

## Validation

- Exact-head workflow [48401834103](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48401834103), SHA `7a02b70fc68a5f05ffae02375e6d97b2e178b76a`.
- At documentation time: static/typecheck PASS; Workers runtime PASS; Node contract PASS; no-deploy production build PASS; pinned Agent Browser installation IN_PROGRESS; browser qualification NOT VERIFIED.
- No exact-head success claim. If the run fails, inspect step logs and artifact before further changes.
- No local test run in this environment.

## Governance and boundaries

- Canonical `Основной` remains `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; no merge, deployment, or canonical code write.
- Active ruleset #26550182 applies to canonical branch and requires PR + review-thread resolution. Direct branch protection endpoint returned 403, so branch protection details are NOT VERIFIED; ruleset is verified.
- PRs #243/#244 remain open drafts; no review or merge performed.
- Gemini/Claude: NOT RUN. No dispatch/controller invocation.
- Secrets: not read. Provider/model calls: none. Cloudflare writes/resources: none. Production: untouched.
- No account/plan or free-tier entitlement claim.

## Status and next step

- Pass 259 code/test synchronization change: SUCCEEDED (commit created).
- Exact-head CI: RUNNING at time of report; browser result NOT VERIFIED.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.
- Next: read run 48401834103 to completion. If browser passes, inspect artifact for authenticated shell, WebSocket Connected, reconnect after reload, 390x844 and 1440x900 viewport checks, CSP/network restrictions, and evidence digest. If it fails, use new evidence to isolate the next specific failure without weakening security gates.
