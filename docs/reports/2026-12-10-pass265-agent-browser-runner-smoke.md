# Pass 265 — Agent Browser on GitHub-hosted runner

**Date:** 2026-12-10  
**Status:** EPHEMERAL RUNNER SMOKE VERIFIED; PERSISTENT HOST NOT CONFIGURED; CONTOUR A NOT ACCEPTED

## Target and scope

- Repository: `VlDMlNSh/developer-cloud-pool`
- Base: `Основной` at `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd` (observed before branch creation)
- Working branch: `ops/agent-browser-runner-smoke-2026-12-10`
- PR: [#245](https://github.com/VlDMlNSh/developer-cloud-pool/pull/245), CLOSED / UNMERGED (no merge commit; closure reason not established)
- Final workflow PR head: `4992809e423813548e68dab2def3466beda002f8`; documentation continuation commits were added to the working branch after the PR was closed.
- Scope: dedicated GitHub-hosted Actions job, pinned Agent Browser CLI and managed Chromium, harmless local browser-control smoke only.
- Prohibited: persistent VM enrollment, SentinelX host reassignment, arbitrary site navigation, secrets, provider API calls, deployment, merge, enabling agent dispatch.

## Reuse First

Reused upstream Vercel Labs `agent-browser` instead of building a browser automation runtime. Repository metadata identified `vercel-labs/agent-browser`; its LICENSE is Apache-2.0. The selected CLI release is pinned to `0.45.0`. A prior architecture decision already recommends this upstream CLI and explicitly distinguishes ephemeral Actions jobs from persistent remote browser sessions.

## Implementation

Added `.github/workflows/agent-browser-runner-smoke.yml`:
- `ubuntu-24.04` ephemeral GitHub-hosted runner.
- Node.js 22 via pinned `actions/setup-node` commit.
- `agent-browser@0.45.0` and managed Chrome for Testing.
- `agent-browser doctor` and local `about:blank` DOM assertion.
- No checkout, no external navigation, no secrets, no provider credentials.
- Workflow permission set is empty (`permissions: {}`); PR validation event is declared.
- Browser process is closed at job end; the runner VM is discarded.

## Evidence

Initial workflow commit: `351aec77e38b1e8349b999e9cbf257715f233d78`  
Actions run: [48408975223](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48408975223) — SUCCESS.  
Job: `148678999569` — SUCCESS.

Observed from job logs:
- Agent Browser `0.45.0` installed.
- Chrome for Testing `160.0.8195.19` installed.
- `agent-browser doctor`: 8 pass, 1 optional ffmpeg warning, 0 fail.
- Headless launch succeeded.
- Local DOM snapshot contained `AGENT_BROWSER_RUNNER_SMOKE_OK`.
- No external website used; no secrets accessed.

Hardening follow-up commits changed workflow permissions to empty and added PR trigger. Final PR head `4992809e423813548e68dab2def3466beda002f8` has NOT received exact-head CI evidence at report time. Initial success must not be misrepresented as validation of the later hardened head.

## SentinelX and persistence boundary

SentinelX inventory was re-read:
- Free plan: one active slot available.
- Connected hosts: 0.
- Enrolled Mac mini `host_5f7264034bdf0b51`: OFFLINE.
- `mh-dev-01` and `mh-dev-02`: DISABLED by owner.
- Default host remains the offline Mac mini and is not connected.

A GitHub-hosted runner is ephemeral. It cannot be enrolled as a durable SentinelX host or retain a browser installation/session across jobs. Therefore no SentinelX slot was consumed or reassigned, and no persistent browser service exists. A self-hosted VM would be a different architecture and must be positively identified and security-qualified before enrollment.

## Metrics and gates

- Runtime implementation: one bounded CI workflow.
- Verified: initial workflow install + local browser-control smoke.
- Exact-head CI for final workflow PR SHA: VERIFIED / SUCCESS (runs `48409452674`, `48409489029`; Pool Contract `48409488979`).
- External/public navigation: NOT RUN.
- Authenticated owner browsing: NOT RUN.
- Persistent browser session/UI: NOT IMPLEMENTED.
- SentinelX connected runner: NOT RUN / BLOCKED by absence of an online persistent runner VM.
- Secrets read: 0.
- Deployments / production mutations: 0.
- PR #245 review submissions: 0; inline review threads: 0. GitHub merge-status endpoint returned 404, confirming the closed PR is NOT MERGED despite a populated merge_commit_sha metadata field. Closure actor/reason: NOT VERIFIED. Formal independent review: NOT RUN.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: DEFERRED.

## Next

1. Reconcile why PR #245 is closed, and perform the required governance/review checks before considering any integration. Do not merge automatically.
2. If persistent SentinelX browser execution is required, owner must provide/identify a stable self-hosted Linux VM. Do not enroll a GitHub-hosted ephemeral runner.
3. Keep browser jobs isolated from untrusted PR code and do not grant them secrets or write permissions.
4. Continue Contour A acceptance work only; Contour B remains prohibited.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
