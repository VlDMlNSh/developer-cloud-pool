# PASS359 — SentinelX runner and Agent Browser reconciliation

**Date:** 2026-12-16  
**Status:** VERIFIED (GitHub metadata, merged PRs, CI and workflow contract read-back); live SentinelX runtime NOT VERIFIED; Contour A NOT ACCEPTED; Contour B BLOCKED.  
**Canonical target:** `Основной` @ `cfd948133ed52717de0ad82404dba6a405f7961f`.  
**Working documentation branch:** `docs/pass357-daily-audit-2026-12-13`, continuing PR #278; not canonical and not merged.

## Verified evidence

| Component | Evidence | Result |
|---|---|---|
| SentinelX runner bridge | PR #266 merge `bbf5e57cd70d8c00ca4499211202184cc75ff0de` | Merged |
| Dispatch isolation | PR #267 merge `9c8f9672ff4b1ee3d13ef22a926fabdf466952d3` | Merged |
| Browser service identity smoke | PR #276, run [49122907982](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49122907982), job `151108125260` | SUCCESS |
| Chrome/AppArmor correction | PR #277 merge at canonical `cfd948133ed52717de0ad82404dba6a405f7961f` | Merged |
| Exact-head PR CI | Runs `49123428432`, `49123428476` | SUCCESS |
| Post-merge canonical CI | Run [49123543866](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49123543866) | SUCCESS |
| Public web browsing workflow | PR #246 | OPEN/DRAFT/UNMERGED |
| Live SentinelX enrollment | No post-merge dispatch evidence | NOT RUN |
| Remote control via real host | No connected runner evidence | NOT VERIFIED |
| Live browser session through SentinelX | No evidence | NOT RUN |
| Teardown of real enrolled host | No evidence | NOT VERIFIED |

## Technical interpretation

PR #276 tested Agent Browser 0.45.0 under a local unprivileged `sentinelx` service identity with isolated HOME/XDG/socket paths on a GitHub-hosted Ubuntu 24.04 runner. The successful run includes doctor (8 pass, 1 warning, 0 fail), browser launch, `about:blank` open, snapshot, URL verification, close and cleanup. This is useful integration evidence, but it does not exercise SentinelX cloud enrollment or remote command transport.

PR #277 addresses Chrome's Ubuntu 24.04/AppArmor user-namespace restriction. It stages Chrome root-owned and non-writable and grants `userns` only to the exact staged executable through a dedicated AppArmor profile. Chrome's own sandbox remains enabled; `--no-sandbox` is not used.

PR #266/#267 implement the temporary SentinelX enrollment workflow and separate manual dispatch from PR-only checks. The workflow consumes `SENTINELX_ENROLL_CODE`; secret presence/freshness cannot be inferred from its name or prior owner messages. Secret values were not accessed.

## Governance and safety

Ruleset #26550182 is active on `refs/heads/Основной`, requires PRs, disallows deletion/non-fast-forward, requires review-thread resolution, has zero required approving reviews and no bypass actors. This is not independent security acceptance. No merges were performed in this pass.

No secret values, tokens or API keys were read. No Actions dispatch, host enrollment, provider/model call, production deployment or mutation occurred. No physical host was used. No paid service was used. Contour B was not started.

## Metrics

- Source/runtime files changed: 0.
- Documentation files updated/added on the working branch: 2 in this pass (Context Window and checkpoint; report added separately).
- Workflow dispatches: 0.
- Secrets read/changed: 0.
- Provider/model calls: 0.
- Runtime smoke evidence re-read: 1 successful job.
- Time: no reliable wall-clock measurement recorded; no time estimate claimed.

## Blockers and next action

1. A fresh one-time SentinelX enrollment code must be created by the owner and set in the repository Actions secret through the authorized UI. Secret presence/freshness is NOT VERIFIED; do not trigger dispatch until owner confirms the rotation.
2. Then run exactly one manual workflow dispatch on `Основной` and inspect enrollment, connected host inventory, exact capabilities/allowlist, Agent Browser remote open/snapshot/close, and unconditional teardown.
3. Separately qualify authenticated Console/OAuth, Turnstile, hosted persistence, mobile/desktop browser E2E and deployment under free-tier constraints.
4. Complete independent security/acceptance evidence; successful CI or merged PRs alone do not accept Contour A.

**Final:** SentinelX bridge implementation MERGED; browser local service-user smoke VERIFIED; real SentinelX remote runtime NOT VERIFIED; Contour A NOT ACCEPTED; Contour B BLOCKED.

MediaHub canonical map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
