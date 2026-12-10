# Pass 273 — GitHub-hosted runner isolation capability probe and first autonomous-cycle estimate (2026-12-10)

## Status

- **VERIFIED:** PR #246 current refs/state; exact-head CI 3/3 SUCCESS on `1f3c69f0031c33a71372d3dc46763b202815ad76`; standard `ubuntu-24.04` runner capability checks; current workflow read-back; timestamped dispatch gate value `false` in the Contract Validation job.
- **PARTIALLY VERIFIED:** runner can create a network namespace with loopback only and no IPv4/IPv6 default route. This is useful isolation plumbing, not a browser execution proof.
- **BLOCKED:** Agent Browser/Chromium did not start under a separate unprivileged UID or inside the isolated network namespace because Chromium reported `No usable sandbox`. No `--no-sandbox` bypass was used.
- **NOT VERIFIED:** safe Chromium sandbox path for distinct UID, network namespace + proxy connectivity, browser egress policy, DNS rebinding, redirect/subresource/WebSocket/WebRTC controls, cgroup delegation, independent review identity, automatic merge authority and production launch.
- Contour A remains **BLOCKED / NOT ACCEPTED**. Contour B remains **BLOCKED**.

## Target, scope and boundaries

- Repository: `VlDMlNSh/developer-cloud-pool`
- Branch: `ops/agent-browser-runner-setup-2026-12-10`
- Target HEAD: `1f3c69f0031c33a71372d3dc46763b202815ad76`
- Canonical `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`
- PR #246: OPEN / DRAFT / UNMERGED, base `Основной`; 47 commits / 19 changed files at read-back; formal reviews 0; review threads 0.
- Scope: read-only capability measurements on a disposable standard GitHub-hosted runner. No firewall rule, route, sysctl, network configuration, cgroup configuration, package install, secret, deployment or persistent host state was changed by the probe.
- No Gemini/Claude dispatch, model/provider calls, Cloudflare/SentinelX changes, merge, production access or billing changes.

## Exact-head CI

All selected runs identify exact head `1f3c69f0031c33a71372d3dc46763b202815ad76`:

| Workflow | Run / job | Result |
|---|---|---|
| Agent Browser Runner Smoke (push) | [48493373391](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48493373391) / 148969862639 | SUCCESS |
| Agent Browser Runner Smoke (pull_request) | [48493378976](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48493378976) / 148969661643 | SUCCESS |
| Pool Contract Validation (pull_request) | [48493378890](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48493378890) / 148969538522 | SUCCESS |

Contract Validation log:
- Parsed all 7 workflow YAML files.
- `POOL_CONTRACT_VALIDATION=PASS`.
- Environment exposed `POOL_DISPATCH_ENABLED: false` at 2026-12-10 07:11 UTC. This is a timestamped state only; re-read immediately before any future dispatch.

## Runner capability findings

Observed on both push and pull-request runner jobs:

| Capability | Observation |
|---|---|
| Runner identity | UID 1001 (`runner`) |
| Passwordless sudo | AVAILABLE |
| `unshare`, `setpriv`, `iptables`, `ip6tables`, `nft`, `timeout` | AVAILABLE |
| `CAP_NET_ADMIN`, `CAP_SYS_ADMIN` on sudo process | YES |
| Root network namespace creation | AVAILABLE |
| Root private mount namespace creation | AVAILABLE |
| IPv4/IPv6 firewall read commands | AVAILABLE |
| nft ruleset read | AVAILABLE |
| Drop privileges to `nobody` | AVAILABLE |
| Unprivileged user namespace | UNAVAILABLE |
| cgroup | v2; controllers visible, but root cgroup and `cgroup.subtree_control` are not writable |
| Bubblewrap | NOT INSTALLED |
| Separate-UID Agent Browser + Chromium | FAILED / NOT VERIFIED |
| Agent Browser in isolated network namespace | FAILED / NOT VERIFIED |

### Browser sandbox failure

- The runner found the pinned Chrome for Testing binary `160.0.8195.19`.
- The separate-UID probe mounted the browser directory read-only in a private mount namespace and attempted to launch Agent Browser under UID 65534. Chromium exited before DevToolsActivePort with `No usable sandbox`.
- The network namespace probe successfully observed loopback only and no IPv4/IPv6 default route. The browser launch inside that namespace failed with the same Chromium `No usable sandbox` error.
- The logs recommend `--no-sandbox` as a workaround. That workaround was deliberately **not** used because it removes Chromium's process sandbox and would invalidate the isolation objective.
- This result does not prove an attacker can escape the runner; it proves this tested distinct-UID/network-namespace profile is not yet a usable qualified browser executor.

### Design implication

The hosted runner has useful kernel namespace/firewall capabilities, but the required browser sandbox path must be solved first. Next investigation should inspect whether the downloaded browser package contains a suitable `chrome-sandbox` helper, its ownership/mode/capabilities, and whether it can be enabled safely on a disposable runner. Any SUID helper must be verified against the exact downloaded browser package and must not be installed from an untrusted artifact. If there is no safe compatible path, compare a different maintained browser runtime or keep browser automation out of the privileged executor profile. Do not relax AppArmor/userns controls globally and do not use `--no-sandbox`.

## Current blockers across the first autonomous development cycle

The estimate below is for one narrow first release, not for the full long-term pool:

- One CODE executor profile (Claude Code + ECC + FCC) on ephemeral GitHub-hosted runners.
- One independently operated reviewer identity that can review the exact immutable PR SHA without authoring the change.
- A separate, least-privilege merge/promotion identity; automatic merge only after independent review and exact-head CI.
- One explicitly qualified no-cost provider route, with account/quota-domain isolation and paid fallback disabled.
- A responsive HTTPS status/operations surface for desktop and phone with live evidence/provenance.
- Durable admission, lease/fencing, audit, recovery and immutable artifact references.
- Preview/staging launch and rollback proof. Production deployment still requires explicit owner authorization under the current project policy.

Evidence in the current repository:

| Gate | Current evidence / blocker |
|---|---|
| Owner-only task admission and durable lease | Issue #96 and #140 remain open. PR #170 is a 41-commit/39-file Draft based on an older canonical SHA; current-base reconciliation and live controller/lease qualification remain outstanding. |
| CODE executor and zero-loss lifecycle | Issue #172 remains open; Claude Code + ECC + FCC runtime, task sandbox, fault injection, recovery and provider-free/no-secret execution have not been qualified. |
| Account-isolated routing/quota | Issue #26 remains open; the 24-slot registry is inventory, not proof of credentials/accounts/free quota. Issue #70 retains the need for positive allowlisting of qualified free route IDs. |
| Experience UI / auth | Issue #22 remains open. Static UI and Worker/OAuth code exists in Draft PRs #236/#240/#241/#243, but they are not merged/deployed; OAuth rate-limit abuse and browser security-header gaps remain in Issue #239. |
| Browser egress sandbox | Issue #5 / PR #246: base Agent Browser smoke works; isolated Chromium sandbox failed in Pass 273. |
| Independent review / merge | PR #246 has 0 reviews/threads. Active ruleset #26550182 requires a PR but currently configures 0 required approvals. No separate reviewer and merge identities have been qualified. |
| Artifact integrity and rollback | Issue #133 still records byte-to-digest/immutable-reference qualification as outstanding; artifact lifecycle/restore evidence is incomplete. |
| Governance and dispatch | Issue #1 remains open. Exact-head Contract Validation read `POOL_DISPATCH_ENABLED=false`; the dispatch gate remains closed. |

Relevant PR state:
- PR #107 (optional Gemini candidate) remains OPEN/DRAFT/UNMERGED; do not make it a launch dependency.
- PR #170 (D1 admission/lease proof) remains OPEN/DRAFT/UNMERGED and is based on an older canonical SHA.
- PRs #236/#240/#241/#243 are OPEN/DRAFT/UNMERGED; their historical exact-head CI passed, but there is no merge, hosted qualification or independent acceptance.
- PR #246 remains OPEN/DRAFT/UNMERGED.

## Remaining engineering-hours estimate

### Defined finish line

The estimate answers: “When can the Cloud Pool complete one safe end-to-end development cycle by itself?” The finish line is:

1. A trusted owner task is admitted once and bound to an immutable target SHA.
2. One qualified CODE executor creates a bounded change and opens a PR.
3. A genuinely separate reviewer identity independently reviews that exact SHA and records a review result.
4. A separate merge/promotion identity merges only when required review, CI, security and provenance gates pass.
5. The system launches a preview/staging build, records evidence and can roll back.
6. No provider secret is exposed, no paid fallback occurs, and production remains behind explicit owner authorization.

This excludes optional Gemini waves, 20-way concurrency, extra provider accounts, persistent server-3 workspace, MediaHub/Contour B and unrestricted production autonomy.

### Work breakdown (engineering person-hours)

| Work package | Estimated hours |
|---|---:|
| Reconcile current-base D1 admission, event provenance, single-use lease/fencing and recovery | 8–14 |
| Qualify one Claude Code + ECC + FCC executor profile, task isolation and failure recovery | 10–16 |
| Verify one free provider route and implement account/quota guardrails | 6–10 |
| Resolve browser sandbox and qualify browser/network boundary | 6–10 |
| Complete responsive console/auth/live evidence and mobile/desktop E2E | 8–12 |
| Implement distinct reviewer identity, formal review gate and separate merge/promotion authority | 6–10 |
| Artifact integrity, integration fault tests, preview launch/rollback and independent qualification | 8–13 |
| **Subtotal** | **52–85** |

- Rounded planning estimate: **55–85 engineering hours**.
- Risk-adjusted estimate: **70–110 engineering hours**, allowing for integration defects, stale-branch reconciliation, provider-route ineligibility and browser-sandbox alternatives.
- At 8 focused engineering hours/day, this is roughly **7–11 active workdays** base or **9–14 active workdays** risk-adjusted. This is not a calendar promise.
- Actual effort logged in this pass: NOT MEASURED. Actual cumulative project hours: NOT MEASURED. These are estimates, not recorded labor.
- External waiting time is excluded: owner provisioning/authorization of a distinct reviewer or merge identity, any necessary approved provider account metadata, and formal owner production approval.
- If no compliant free route or separate independent reviewer identity can be authorized, the target remains BLOCKED rather than being “completed” by weakening the controls.

### Why this is not an hours-to-production promise

The project policy requires explicit owner authorization for production. This estimate covers an autonomous PR → independent review → merge → preview/staging launch workflow. A fully unattended production deploy is a separate governance decision and is not included.

## Next step

Pass 274: inspect the exact downloaded Chromium package's sandbox helper metadata on a fresh runner (`chrome-sandbox` existence, ownership, mode, capabilities and integrity); test a supported sandboxed launch without `--no-sandbox`. In parallel, freeze a current-base dependency map for the D1 admission chain. Keep dispatch disabled and PR #246 Draft.

## Reference

- [PR #246](https://github.com/VlDMlNSh/developer-cloud-pool/pull/246)
- [Issue #5 — Agent Browser ephemeral runner](https://github.com/VlDMlNSh/developer-cloud-pool/issues/5)
- [Issue #22 — secure web console](https://github.com/VlDMlNSh/developer-cloud-pool/issues/22)
- [Issue #26 — provider/account/quota routing](https://github.com/VlDMlNSh/developer-cloud-pool/issues/26)
- [Issue #96 — owner-only /next admission](https://github.com/VlDMlNSh/developer-cloud-pool/issues/96)
- [Issue #140 — current-base D1 admission/lease proof](https://github.com/VlDMlNSh/developer-cloud-pool/issues/140)
- [Issue #172 — Claude Code executor lifecycle](https://github.com/VlDMlNSh/developer-cloud-pool/issues/172)
- [Issue #239 — OAuth and browser security gaps](https://github.com/VlDMlNSh/developer-cloud-pool/issues/239)
- Canonical MediaHub OS map (reference only; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
