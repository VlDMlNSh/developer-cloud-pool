# PASS383 — FCC executor and Cloud Pool dispatch boundary audit

Date: 2026-12-27

## Target
- Cloud Pool canonical branch `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Documentation working branch: `docs/pass372-current-runtime-and-persistent-host-audit-2026-12-27`; PR #283 is OPEN/DRAFT/UNMERGED.
- Executor candidate: PR #287, exact source HEAD `d15ec330f70fdd2d1944085562c87f17fee67390`, base canonical SHA above.

## Scope
One bounded read-only integration audit: re-read exact refs, PR #287 source and tests, exact-head Actions jobs/logs/artifact metadata, canonical Supervisor/Worker workflows, Issue #96 owner admission contract, MediaHub PR #766 status and active branch ruleset. No code change, secret read, provider request, dispatch, merge, deployment, D1 mutation or production mutation.

## Verified evidence
- PR #287 remains OPEN/DRAFT/UNMERGED, 5 files changed, mergeable=true, no formal reviews.
- Exact source-head push FCC workflow [52157282982](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52157282982), job `161281775931`: SUCCESS.
- PR-head FCC workflow [52157288042](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52157288042), job `161281791156`: SUCCESS. Job log confirms pinned FCC installation, official Claude Code CLI 2.1.352 signature/checksum verification, actual `fcc-claude` invocation, one streamed request to loopback mock provider and sanitized PASS evidence.
- Pool Contract Validation [52157288007](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52157288007): SUCCESS; dispatch remains disabled. SentinelX lifecycle job skipped on PR event.
- Artifact 17994998292: 742 bytes; digest `sha256:3e9d2ba9dd1767410095bb068bd8507f81353630eefb721af607bab7573edd4e`; retention through 2027-01-03.
- Pinned FCC commit `eb92e4c07af0d6ad8881dce1cd958c3d072c27c5` contains native Gemini descriptor, credential binding `GEMINI_API_KEY`, Gemini factory and provider tests. PR #287's current integration still uses a synthetic custom OpenAI-compatible provider; it does not exercise Gemini adapter or any live provider.
- Canonical `.github/workflows/pool-supervisor.yml` is heartbeat-only; `scripts/pool-supervisor.mjs` fails closed when dispatch is enabled; canonical `.github/workflows/pool-worker.yml` is retired and refuses DSH execution.
- Issue #96 remains the sole owner-only /next control contract and PLANNED. It requires exact owner comment, immutable SHA, idempotent durable admission and reconciliation before dispatch.
- MediaHub PR #766 remains OPEN/DRAFT/UNMERGED with no independent review; live worker jobs were skipped. Provider key presence and free-tier eligibility are NOT VERIFIED.
- Active ruleset #26550182 applies to canonical `Основной`, requires PR and review-thread resolution, blocks deletion/non-fast-forward, but has zero mandatory approving reviews and no bypass actors.

## Security and integration decision
Provider credentials remain in MediaHub Actions and were not read or copied. A Cloud Pool → MediaHub executor bridge needs an approved cross-repository identity and task-scoped admission/result protocol; no such bridge is currently implemented. The connected GitHub API integration has no workflow_dispatch write action. The existing MediaHub /probe comment is only a no-secret probe, not worker dispatch.

Reuse the pinned FCC and verified Claude Code CLI path. Reuse MediaHub's FCC provider adapter and secret scope after its review/qualification. Do not move provider keys to Cloud Pool, Cloudflare or browser code. Local GPU inference remains deferred until a suitable remote GPU host exists. FCC is AGPL-3.0-only; legal review is required before network-exposed publication/redistribution.

## Result
- FCC + official Claude Code CLI + loopback mock provider: VERIFIED within PR #287 scope.
- Native Gemini adapter source support: VERIFIED; execution through Claude Code: NOT RUN.
- Real provider inference: NOT RUN.
- Cloud Pool authenticated admission/durable lease: NOT QUALIFIED.
- Cross-repository executor bridge: NOT IMPLEMENTED.
- Independent security review: NOT VERIFIED.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

Actual time not measured; estimate not assigned. New dependencies: 0. Defects introduced: 0. Secrets read: 0. Provider calls: 0. Dispatches: 0. Deployments/merges/production mutations: 0.

## Next
Inspect current D1 proof/lease lineage and remediate trusted-time/lease authority before executor dispatch. Then implement a task-scoped cross-repository controller preserving MediaHub secret isolation and full run/artifact provenance. Keep all dispatch disabled until admission, governance and security gates pass.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
