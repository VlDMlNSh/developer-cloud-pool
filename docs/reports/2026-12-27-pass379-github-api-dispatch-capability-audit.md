# PASS379 — GitHub API dispatch capability audit

Date: 2026-12-27
Repository: https://github.com/VlDMlNSh/developer-cloud-pool
Canonical branch: `Основной`
Canonical SHA: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`

## Scope and DoD

Determine whether the connected integrations expose a permitted way to dispatch workflow ID `452035382`, verify the current workflow contract, recheck canonical governance, PR state, CI and SentinelX inventory, and document evidence without reading secrets, enabling persistent hosts, bypassing governance, or using paid services.

## Findings

- Workflow ID `452035382` is active. Source workflow declares `workflow_dispatch` and no inputs. Runner job is restricted to `refs/heads/Основной`, depends on a security-contract job, uses `SENTINELX_ENROLL_CODE`, and is serialized.
- Full GitHub tool inventory was inspected. There is no workflow dispatch operation and no generic GitHub REST POST/PATCH operation. GitHub `fetch` is GET-only and rejects unsupported endpoints. Therefore no authorized dispatch call is available through the current GitHub connector surface.
- No dispatch attempted; no new run ID exists. This is NOT RUN/BLOCKED, not a workflow failure.
- Secret value was not read. Secret presence/freshness cannot be verified through the available connector's supported endpoints.
- Canonical HEAD is `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`. Ruleset 26550182 is active with PR required, review-thread resolution required, 0 required approvals, deletion/non-fast-forward restrictions and no bypass actors.
- PR #283–#286 are OPEN/DRAFT/UNMERGED. Review submissions and inline threads are empty. #284 exact-head CI: 52152862037 and 52152861934 SUCCESS. #285: 52149662339, 52149662303, 52149662296 SUCCESS. #286: 52149876948 and 52149876981 SUCCESS. #285/#286 overlap and must be consolidated before any merge.
- SentinelX Free inventory: 1 active-host slot, 0 connected, 8 offline, 3 disabled. PASS378 host `host_e424813bef668828` remains offline. No operation was attempted against offline/disabled hosts.
- PASS378 dispatch run 52146834363 remains the last confirmed successful ephemeral enrollment/local browser lifecycle. Remote SentinelX command execution and end-to-end task/result/audit routing remain NOT VERIFIED.

## Reuse First

Reuse current GitHub Actions workflow, SentinelX, Agent Browser and existing contracts. No new dependency, alternate dispatch path, paid service or persistent host was introduced.

## Result

- GitHub API dispatch capability audit: VERIFIED.
- Workflow dispatch: NOT RUN / BLOCKED (no authorized POST-capable action exposed).
- Secret metadata: NOT VERIFIED.
- Remote browser execution: NOT VERIFIED.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## Next

Enable an authorized workflow-dispatch operation in the connected GitHub integration (or provide an equivalent approved API authorization preserving repository governance) and a metadata-only secret-presence check. Then dispatch on canonical `Основной`, observe the temporary host, execute the bounded public read-only browser command through SentinelX, capture result/audit, close browser and verify teardown.

Actual engineering time: not measured. Estimated duration: not stated; no reliable basis. Defects introduced: 0. No secrets read, no production mutation, no provider/model dispatch, no deployment, no D1 writes.
