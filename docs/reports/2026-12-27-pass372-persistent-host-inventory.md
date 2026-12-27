# PASS372 — ephemeral browser lifecycle and persistent-host inventory

Date: 2026-12-27  
Canonical target: `Основной` @ `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`  
Working branch: `docs/pass372-current-runtime-and-persistent-host-audit-2026-12-27`  
Scope: read-only repository/CI/SentinelX inventory; documentation only.

## Evidence

- Workflow [52146834363](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52146834363) completed SUCCESS on the target SHA.
- Runner job [161248381058](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52146834363/job/161248381058) completed SUCCESS. Steps confirm pinned SentinelX install, Agent Browser 0.45.0, Chrome 159, doctor 9 pass / 1 warn / 0 fail, DevToolsActivePort ready, browser open/snapshot/close, and teardown step completion.
- The actual teardown log at this canonical SHA runs best-effort cleanup and ends with “cleanup attempted”; it does not assert service inactive, identity/group absence, or residual path removal. Thus PASS372 does not verify teardown.
- PR #280 has stronger cleanup verification in its diff, but remains OPEN/DRAFT/UNMERGED. Its base is stale (`cfd948133ed52717de0ad82404dba6a405f7961f`); the last checks (`52136067930`, `52136067946`) are tied to an earlier head (`7955cd9aa4cfae47d9b3e1831819be7f17e8b344`). Current exact-head CI and independent review are NOT VERIFIED.
- SentinelX inventory: Free plan, one active slot; 0 connected, 8 offline, 3 disabled. Latest ephemeral host `host_e424813bef668828` was disconnected after the workflow. Owner-disabled enrolled hosts: `host_5f7264034bdf0b51` (`Voktors-Mac-mini.local`), `host_58114817a6ab4dd0` (`mh-dev-01`), `host_5bda3b5006655e9e` (`mh-dev-02`). No connected persistent executor is available.
- No operations were attempted against offline or disabled hosts. No secrets read/changed, no provider/model calls, no Gemini/Claude dispatch, no deployment, no production mutation.

## Findings and decision

PASS372 is a successful ephemeral browser smoke test, not a persistent executor qualification and not an end-to-end Cloud Pool acceptance. The free SentinelX slot is available, but no active persistent host occupies it. Reuse SentinelX and Agent Browser; no new component is justified.

The critical path is an owner-approved already-enrolled persistent host reconnecting. Re-enable it in SentinelX Dashboard; do not mint a new enrollment code for a host that is already enrolled but disabled. Once connected, verify exact host ID, capabilities, allowlist, service identity, and a bounded read-only task route before enabling any execution.

## Status

- PASS372 browser smoke: VERIFIED.
- Persistent executor: BLOCKED (no connected persistent host).
- PR #280 teardown implementation: NOT VERIFIED on current canonical base.
- Contour A: NOT ACCEPTED.
- Contour B: BLOCKED.

Actual engineering time: not measured. Remaining work estimate: not assigned; depends first on a persistent host becoming available. Defects introduced: 0. Risks: stale PR base and unverified teardown implementation.
