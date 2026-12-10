# Continuous `/next` research and platform optimization — policy adoption

**Date:** 2026-12-01  
**Status:** DOCUMENTED / ACTIVE POLICY ON WORKING BRANCH  
**Scope:** Cloud Development Pool, Contour A only

## Request and result

Owner requested a permanent, incremental Cloud Pool rollout across every `/next`, plus ongoing platform-wide engineering optimization, AI ecosystem research, mature OSS reuse, testing and integration where justified.

Added `docs/operations/CONTINUOUS-NEXT-RESEARCH-AND-OPTIMIZATION-PROTOCOL.md` as the mandatory per-/next operating policy. The policy requires a state/governance refresh, rolling AI release/security scan, Reuse First candidate evaluation, one bounded experiment, safe reproducible tests, integration only after evidence gates, one platform optimization slice, and a complete Context Window/checkpoint/report update.

## Current ecosystem scan

- LangGraph: MIT license confirmed from upstream LICENSE blob `fc0602feecdd6748623c852ab534e1ca612673c7`; official release page lists `1.2.24` on 2026-11-20 with verified signature. Watch candidate for state/checkpoint/resume; no adoption yet.
- Microsoft Agent Framework: MIT license confirmed from upstream LICENSE blob `9e841e7a26e4eb057b24511e7b92d42b257a80e5`; Microsoft's AI reference lists Python/.NET GA from 2026-04-02. Watch candidate only.
- LiteLLM: DEFER / SECURITY WATCH due vendor-confirmed compromised `1.107.0` release on 2026-10-21 and independent Microsoft analysis. Vendor says keyless cosign began from `v1.111.0-dev.3` on 2026-11-15; any future evaluation needs exact artifact signature/provenance review.
- Open Orchestrators: discovery feed only; use upstream source review before adopting any project.

## Reuse First decision

Retain the existing GitHub Actions + Issues/D1 design as the current control/data-plane baseline. Compare state/checkpoint frameworks against the existing lease/recovery contracts before introducing a new runtime or dependency. No software was installed and no new provider route was enabled in this documentation/research pass.

## Governance and safety

- No Contour B work.
- No provider calls, API-key reads, secret reads, deployment or merge.
- No new dependencies introduced.
- Existing Cloud Pool default branch is `Основной` @ `34e8c055d20874966382a9de1b0c4ed341a667d2` at previous verified read; docs PR #219 stays OPEN/DRAFT/UNMERGED.
- This pass is documentation and public-source research; runtime tests are NOT RUN.

## Next

Use the new policy on every subsequent `/next`. Next bounded engineering experiment: compare the existing Pool lease/checkpoint/recovery design with LangGraph and Microsoft Agent Framework using public source and a no-secret synthetic proof; adopt neither until security, compatibility, cost and governance gates pass.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
