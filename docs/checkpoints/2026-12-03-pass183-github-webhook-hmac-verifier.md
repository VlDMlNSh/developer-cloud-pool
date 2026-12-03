# PASS183 checkpoint — GitHub webhook HMAC verifier

Date: 2026-12-03
Status: pure verifier/tests VERIFIED on exact PR HEAD; live ingress NOT RUN.
Canonical target: `Основной @ 34e8c055d20874966382a9de1b0c4ed341a667d2`
Code branch: `feat/pass183-github-webhook-hmac-verifier-2026-12-03`
PR #225 final tested HEAD: `02293fb58b8cce76dd6289d1a5590ec84bf535ec`
Docs branch: PR #219, `docs/next-agent-pool-operating-model-2026-12-01`

## Work
- Added `scripts/github-webhook-hmac.mjs`: pure Worker-compatible HMAC-SHA256 verifier over exact `ArrayBuffer` / `ArrayBufferView` bytes, using non-extractable Web Crypto key and native `subtle.verify`.
- Added `scripts/github-webhook-hmac.test.mjs`: official GitHub vector, malformed header/input, body mutation, wrong secret, Unicode byte exactness, buffer views and fail-closed crypto failures.
- Added test step to `.github/workflows/pool-contract-validation.yml`.
- New dependencies: 0. No Node-specific runtime imports.

## Evidence
- Local Node v22.16.0: 26 tests passed / 0 failed using a temporary local copy matching repository source.
- Exact-head Pool Contract Validation: run `47081730929`, job `144167137412`, SUCCESS on `02293fb58b8cce76dd6289d1a5590ec84bf535ec`.
- Logs: YAML 5/5 parsed; `POOL_CONTRACT_VALIDATION=PASS`; HMAC `26/26` passed, 0 failed.
- Existing Node20 action pin warning is non-failing; deferred.

## Boundaries
- No HTTP Worker endpoint, secret read/provisioning, GitHub App/webhook, D1/Queue, migration, trigger change, dispatch, provider/agent call, deployment or merge.
- PR #225 OPEN/DRAFT/UNMERGED, 0 reviews. Ruleset active but approval count 0.
- Separate Zizmor/security review NOT RUN; no security qualification.
- Helper caller must bound body size and supply original request bytes. HMAC check does not perform event authorization or replay prevention.
- Issue #96/#140 remain OPEN.
- Time/cost NOT MEASURED.

## Next
Independent security review and current Zizmor audit; then reconcile the single current-base D1 path under Issue #140. Only then implement the HTTP receiver and delivery replay state. Keep live ingress/hosted services/dispatch disabled.

Report: ../reports/2026-12-03-pass183-github-webhook-hmac-verifier.md
Context Window: ../context/GITHUB-CONTEXT-WINDOW.md
Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
