# Pass 265 — Agent Browser on GitHub-hosted runner (2026-12-10)

## Scope and target

Implement and verify a bounded Agent Browser setup on GitHub-hosted Actions runners only.

- Canonical Cloud Pool `Основной` target SHA: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Implementation branch: `ops/agent-browser-runner-setup-2026-12-10`.
- Exact implementation SHA: `f2746035e7bec11355ad37069446f08aec512bab`.
- Workflow: `.github/workflows/agent-browser-runner-smoke.yml`.
- PR #246: OPEN / DRAFT, base `Основной` at `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- PR #245 was closed unmerged as superseded by #246.

## Reuse First

- REUSE Vercel Labs `agent-browser` CLI rather than implementing browser automation.
- Upstream: https://github.com/vercel-labs/agent-browser
- Upstream license: Apache-2.0 (LICENSE read from upstream main).
- Upstream repository is public and not archived; latest commit inspected during this pass was `95bad4a1944efb5f38824f9a81ab0b4c27825be6`, dated 2026-12-08.
- Pin installed CLI to `agent-browser@0.45.0`, matching the previously successful Pass 261 browser E2E workflow.
- Reuse its managed Chromium installation and version-matched core skill. No new project runtime dependency or lockfile modification.

## Implementation

Added a dedicated workflow with:
- `ubuntu-24.04` GitHub-hosted runner.
- Node.js 22 setup action pinned to commit `820762786026740c76f36085b0efc47a31fe5020`.
- Empty GitHub Actions permissions (`permissions: {}`); no checkout step.
- Pinned `agent-browser@0.45.0` install and managed Chromium install.
- `agent-browser skills get core` executed before browser commands; output is kept under `RUNNER_TEMP` and checked non-empty.
- `agent-browser doctor`.
- A local `about:blank` DOM-control smoke test with a unique assertion marker.
- Cleanup closes the browser. No external website is navigated.

The workflow is scoped to this implementation branch for push, supports pull_request and manual dispatch. It is a job bootstrap/smoke test, not an always-on service.

## Exact-head verification

- Run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48409827627
- Run ID: `48409827627`; job ID: `148682057271`.
- Event: `push`; target SHA exactly matches `f2746035e7bec11355ad37069446f08aec512bab`.
- Start: `2026-12-09T21:30:06Z`; completion observed: `2026-12-09T21:30:56Z`; elapsed workflow wall time: 50 seconds.
- Result: SUCCESS. All job steps completed.
- Agent Browser: `0.45.0`.
- Chromium: Chrome for Testing `160.0.8195.19`.
- Doctor: 8 PASS, 0 FAIL, 1 WARN (FFmpeg absent; needed only for video recording, not this browser workflow).
- Headless launch + `about:blank`: PASS (doctor reported 0.82s).
- Core skill retrieval: completed and non-empty.
- DOM smoke marker assertion: PASS.
- External website navigation: none.

Earlier successful setup baseline: run https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48408975223 (SUCCESS). The exact final SHA is independently verified by run 48409827627.

## SentinelX / runner boundary

Current SentinelX inventory:
- Free plan, one active host slot, zero active hosts.
- `Voktors-Mac-mini.local` is enrolled but OFFLINE.
- `mh-dev-01` and `mh-dev-02` are DISABLED by the user.
- Default host still points to the offline Mac mini.

A GitHub-hosted `ubuntu-24.04` runner is ephemeral and destroyed after its job. It must not be enrolled or designated as the persistent SentinelX default host. The workflow does not install SentinelX, expose an inbound endpoint, persist browser sessions, or change SentinelX state. A persistent self-hosted VM would require a separately identified and qualified host; this pass does not create one.

## Security and governance

- GitHub Actions permissions are empty; workflow has no checkout.
- No GitHub/provider secrets, browser cookies, auth vault, or API credentials were read or supplied.
- No external website, OAuth, Turnstile, model API, or Cloudflare resource was contacted.
- No task dispatch, deployment, billing change, VM provisioning, or merge.
- Active ruleset #26550182 on `refs/heads/Основной`: PR required, zero required approvals, stale reviews dismissed, review-thread resolution required, no bypass actors; deletion and non-fast-forward prohibited.
- PR #246 is OPEN/DRAFT, with no submitted reviews or review threads at time of inspection.
- PRs #236/#240/#241/#243 remain OPEN/DRAFT; Issue #239 remains OPEN.
- PR #245 is CLOSED, UNMERGED, superseded by #246.

## Metrics

- Workflows executed for this pass: 3 successful smoke runs; latest exact target run #48409827627 SUCCESS.
- Final target SHA verified: yes.
- CLI/browser install: PASS.
- Core skill load: PASS.
- Browser launch + local DOM smoke: PASS.
- Secrets read: 0.
- External navigation/provider calls: 0.
- Deployments/resource creation: 0.
- Actual workflow elapsed time: 50 seconds (GitHub run timestamps).
- Actual engineering time: not instrumented; no estimate asserted.
- New runtime dependencies: 0.

## Decision and next step

- Agent Browser installation and local control on an ephemeral GitHub-hosted runner: VERIFIED.
- Persistent Agent Browser service: NOT IMPLEMENTED.
- SentinelX persistent host: NOT AVAILABLE / NOT VERIFIED (no connected host).
- PR #246 merge: NOT DONE; keep Draft pending review/governance.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: BLOCKED.

Next: independently review PR #246's narrow workflow diff and verify its governance/CI before considering merge. Keep persistent SentinelX enrollment separate and only target a stable, owner-authorized VM; do not enroll a GitHub-hosted runner.
