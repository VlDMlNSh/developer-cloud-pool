# PASS182 checkpoint — owner /next authenticated ingress

Date: 2026-12-03
Status: architecture proposal WRITTEN / read-back VERIFIED; implementation NOT RUN.
Canonical target: `Основной @ 34e8c055d20874966382a9de1b0c4ed341a667d2`
Docs branch: PR #219, `docs/next-agent-pool-operating-model-2026-12-01`
PR #188: `78d9c64ef515e5e36520578028014414daa54fb4` — stale base, OPEN/DRAFT/UNMERGED.
PR #218: `cebf5091e377fddf5243e300c892f4dcafe85810` — stacked on #188, OPEN/DRAFT/UNMERGED.
PR #221: `454d89a490f448be83f7ef5045bd9493522ff1e0` — current-base, OPEN/DRAFT/UNMERGED.

## Work

- Reuse First completed: native Workers Web Crypto for HMAC, current local D1/Miniflare proof line, existing source-comment receipt; Octokit is reference-only; no new dependency.
- Proposed topology: GitHub App `issue_comment` webhook → raw-body HMAC verifier → minimal D1 ingress inbox → Queue → REST API reconciliation → fixed `workflow_dispatch` transport → GitHub Actions OIDC receipt redemption → existing canonical D1 task receipt.
- Authority remains exact owner `/next` comment on Issue #96; `comment.id` stays command idempotency key; `X-GitHub-Delivery` is delivery/retry identity.
- `workflow_dispatch` is proposed as notification only, not authority. Manual runs without a matching unconsumed authenticated receipt/run identity fail closed.
- App permission candidate: Issues read, Contents read, Actions write; one repository only. App private key and webhook secret are distinct Worker secrets. Neither was read or created.
- No migration 0019 until Issue #140 current-base D1 reconciliation.
- Free Queues: 10,000 operations/day and 24h retention. D1 Free: 5M rows read/day, 100K written/day, 5GB account storage, 500MB/database; quota exhaustion returns errors until 00:00 UTC. No paid fallback.

## Verification

- Re-read canonical HEAD: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Re-read issues #96/#140 OPEN, PR states/base/head, active ruleset #26550182 and zero formal reviews #188/#219/#221.
- Existing exact-head runs:
  - #188: `46502758854` Pool / `46502758901` D1 — SUCCESS.
  - #218: `46755599790` Pool / `46755599779` D1 — SUCCESS.
  - #221: `46981809531` Pool — SUCCESS; prior Pass180 count 31/31.
- No new tests executed; this pass changes docs only.
- New runtime deps 0; code changes 0; secret reads/creation 0; App config 0; hosted resource operations 0; workflow/agent/provider dispatch 0; deployment/merge/default branch change 0.
- Time/cost/throughput NOT MEASURED.

## Gates / blockers

- Workflow-dispatch-as-transport needs explicit clarification in Issue #96 and independent review; it must never authorize work absent authenticated D1 receipt.
- GitHub App webhook and Actions:write privilege not configured or reviewed.
- OIDC verification and single-use run claim not implemented.
- D1 inbox schema not implemented; PR #188/#218 lineage still stale/stacked.
- Zizmor HIGH remains open until exact-head audit proves safe trigger replacement; no suppression.
- Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.

## Next

Build the pure HMAC verifier + adversarial tests only, on a clean current-default branch. Defer hosted setup and migration 0019 until Issue #140 selects one current-base D1 integration path.

Contract: ../contracts/2026-12-03-owner-next-authenticated-webhook-ingress-v1.md
Report: ../reports/2026-12-03-pass182-owner-next-authenticated-ingress-contract.md
Context Window: ../context/GITHUB-CONTEXT-WINDOW.md
Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
