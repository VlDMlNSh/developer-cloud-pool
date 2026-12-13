# PASS338 — SentinelX ephemeral GitHub-hosted runner implementation

Date: 2026-12-13

## Status

- Implementation: **SUCCEEDED** — dedicated workflow, least-privilege SentinelX config, Agent Browser policy and static contract test added in PR #266.
- Source-level security invariants: **VERIFIED** — 4/4 independent read-back assertions against the current branch contents.
- Exact-head CI: **NOT VERIFIED** — latest feature head has no check runs returned.
- Live SentinelX enrollment and Agent Browser through MCP: **NOT RUN** — no enrollment secret configured and no host enrolled.
- Contour A: **NOT ACCEPTED**. Contour B: **BLOCKED**.

## Execution contract

- Target base: `Основной` @ `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`.
- Feature branch: `ops/sentinelx-ephemeral-runner-pass338-2026-12-13`.
- Current feature HEAD: `5176bb5190c2931c0a1b9eaa466bd14565a80ffe`.
- PR: [#266](https://github.com/VlDMlNSh/developer-cloud-pool/pull/266), OPEN / DRAFT / UNMERGED, base `Основной`, mergeable=true at last read.
- Scope: isolated Actions workflow, static security tests and browser policy only.
- Prohibited: physical hosts, paid fallback, secret reads, enrollment before workflow readiness, deployment, merge and production mutation.

## Reuse decisions

- **REUSE** Vercel Labs Agent Browser 0.45.0 and the curated allowlist/default-deny policy model already implemented and tested in PR #246. No browser runtime reimplementation.
- **REUSE / ADAPT** official SentinelX Apache-2.0 installer and agent. Installer source pinned to `pensados/sentinelx-cloud-installer` commit `918fa351cf1c487780e732f1ec50c49f8d0bcfa4`; enrollment helper URL pinned to the same commit; core checkout pinned to `pensados/sentinelx-cloud-core` commit `5ea199dfbfe8da1b11f1013c51dd628775ee98ce`. The upstream installer clone step is minimally adapted to checkout the exact core commit instead of a moving branch.
- **BUILD** only the GitHub Actions bridge and its contract tests.

Upstream references:
- https://github.com/pensados/sentinelx-cloud-installer
- https://github.com/pensados/sentinelx-cloud-core
- https://github.com/VlDMlNSh/developer-cloud-pool/pull/246

## Implementation

Added in PR #266:
- `.github/workflows/sentinelx-ephemeral-runner.yml`
- `.agent-browser/free-web-surfing.json`
- `.agent-browser/public-read-only-policy.json`
- `tests/test_sentinelx_ephemeral_runner.py`

Security properties:
- GitHub-hosted `ubuntu-24.04`, fixed concurrency group, no concurrent enrollment.
- `contents: read`, checkout credentials not persisted, pinned action revisions.
- Workflow dispatch only for the host-enrollment job; pull-request runs are contract-only.
- One-time code sourced only from `secrets.SENTINELX_ENROLL_CODE`, exposed only to the two required steps, explicitly masked, never written to outputs, artifacts or caches.
- SentinelX config is pre-created before install: `script_run` disabled, strict exec mode, only `agent-browser` allowed, no passwordless sudo.
- Browser actions default-deny; only navigation and snapshot are allowed; output bounded to 30,000 characters and domains curated.
- Six-minute remote-control window; 16-minute job timeout; unconditional cleanup attempts to close browser, stop/disable service and remove identity, service, config and profile.
- The one-time code is not minted or stored in GitHub yet.

## SentinelX live evidence

- Free plan: one active slot, zero connected hosts, one slot available.
- One previously enrolled physical Mac mini remains offline; two other physical hosts remain disabled. None were contacted or activated.
- `sentinel_capabilities(detail=summary)` returned `agent_offline`; current live capabilities/allowlist cannot be verified until a temporary runner connects.
- Official installer source confirms `SENTINELX_ENROLL_CODE` non-interactive enrollment, `SENTINELX_SKIP_SUDO=1`, systemd service lifecycle and config preservation when `/etc/sentinelx/config.yaml` already exists. The workflow pre-stages the restrictive config before install.
- No enrollment code minted, no secret configured, no host enrolled, no secret read.

## Tests and CI

- Workflow syntax/security-invariant validation run `49077046564`: SUCCESS on earlier PR head `44c725fc104359a973a6b4c53edc54b253c3d509`.
- Contract workflow run `49077046573` on that earlier head failed before tests because `actions/setup-python` rejected `cache: false`; failure was diagnosed from job logs.
- Removed the unsupported cache input and corrected indentation-sensitive policy assertions in later commits.
- Latest feature HEAD `5176bb5190c2931c0a1b9eaa466bd14565a80ffe`: exact-head check-runs lookup returned zero; CI **NOT VERIFIED**.
- Current source read-back checks: 4/4 passed for secret scoping, least-privilege config, pinned upstream revisions, teardown and default-deny browser policy.
- Python unittest suite: **NOT RUN** on the latest head. Do not treat source inspection as a substitute for CI.

## Governance and safety

- PR #266 remains Draft and unmerged. No attempt to bypass branch rules or merge gates.
- The workflow's `workflow_dispatch` path is not yet runnable from the default branch until the workflow is integrated; do not dispatch against an unmerged feature.
- No enrollment code minted. No GitHub Actions secret created. No physical host, paid service, deployment, Worker/D1 mutation or production action.
- Gemini roles: NOT RUN; not required for this bounded workflow implementation pass.
- No host capabilities, browser smoke, executor lifecycle or cleanup runtime evidence yet.

## Metrics

- Engineering time: not measured by an independent timer; do not report a factual duration.
- Remaining time: not estimated because CI and owner secret action timing are unknown.
- Defects: one CI configuration defect (`setup-python cache: false`) fixed in source; exact-head confirmation pending.
- Critical path: exact-head CI → workflow availability on default branch under normal PR governance → owner creates the one-time GitHub Actions secret without sending it in chat → dispatch → live capability check → remote Agent Browser smoke → teardown verification.

## Next mission

1. Obtain exact-head CI for `5176bb5190c2931c0a1b9eaa466bd14565a80ffe`; resolve any failures.
2. Recheck PR #266 base, ruleset, exact-head checks and mergeability. Do not merge while mandatory gates are unverified.
3. After the workflow is available on the default branch and approved for dispatch, have the owner create the one-time enrollment code directly in SentinelX and store it as GitHub Actions secret `SENTINELX_ENROLL_CODE`. The code must never be pasted into chat.
4. Dispatch one bounded run; verify the exact runner host, full capabilities and least-privilege allowlist through SentinelX; execute Agent Browser public-page smoke through `sentinel_exec`; verify cleanup and disconnection.
5. Update the same Context Window and SentinelX context after evidence is collected.

