# PASS183 — pure GitHub webhook HMAC verifier

Date: 2026-12-03
Status: pure verifier + adversarial tests VERIFIED on exact PR HEAD; live ingress NOT RUN.
Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Frozen target and scope

- Repository: `VlDMlNSh/developer-cloud-pool`.
- Canonical default branch: `Основной`.
- Canonical target SHA: `34e8c055d20874966382a9de1b0c4ed341a667d2` (re-read before branch creation and after PR validation).
- New code branch: `feat/pass183-github-webhook-hmac-verifier-2026-12-03`.
- PR #225: OPEN / DRAFT / UNMERGED; base `Основной` at exactly `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Final exact tested PR HEAD: `02293fb58b8cce76dd6289d1a5590ec84bf535ec`.
- Scope: pure HMAC-SHA256 signature verifier using Worker Web Crypto, adversarial Node tests and invocation from Pool Contract Validation.
- Explicit exclusions: no HTTP endpoint/Worker handler, no webhook registration, no secret creation/read, no GitHub App, no D1/Queue, no schema migration, no trigger change, no dispatch, no executor/provider call, no deployment, no merge or production mutation.

## Implementation

Added:
- `scripts/github-webhook-hmac.mjs`
- `scripts/github-webhook-hmac.test.mjs`

Updated:
- `.github/workflows/pool-contract-validation.yml` to execute `node --test scripts/github-webhook-hmac.test.mjs`.

Verifier contract:
- Accepts only a non-empty secret, exact `sha256=` prefix and a 64-hex-character SHA-256 digest.
- Accepts raw `ArrayBuffer` or `ArrayBufferView` bytes only; rejects strings/arrays/missing body. View offset and byte length are respected by Web Crypto.
- Imports the secret as a non-extractable HMAC/SHA-256 key with `verify` usage only.
- Calls `crypto.subtle.verify("HMAC", key, signature, rawBody)`; it does not calculate or compare digest strings in JavaScript.
- Any malformed input, missing Web Crypto or crypto exception returns `false`.
- Never parses, decodes, normalizes or reserializes the body; no logs, storage, replay state, event authorization or dispatch.

Caller boundary:
- The eventual HTTP receiver must enforce a body-size limit before passing the original bytes to this function.
- The helper does not implement request size policy, header extraction, HMAC secret retrieval, webhook event validation, delivery dedupe, replay prevention or HTTP response handling. Those remain NOT IMPLEMENTED.

## Tests and exact-head CI

Local:
- Node `v22.16.0`.
- Executed `node --test` using a temporary local copy matching the repository source/test files.
- 26 passed, 0 failed.

GitHub Actions:
- Pool Contract Validation run `47081730929`: SUCCESS.
- Exact head: `02293fb58b8cce76dd6289d1a5590ec84bf535ec`.
- Job: `144167137412`, SUCCESS.
- Job log confirms:
  - all five workflow YAML files parsed;
  - `POOL_CONTRACT_VALIDATION=PASS`;
  - HMAC suite: 26 tests, 26 passed, 0 failed, 0 skipped/cancelled.
- Covered official GitHub public HMAC-SHA256 vector; wrong secret; single-byte body mutation; modified digest; uppercase hex; missing/empty/wrong-prefix/truncated/extended/non-hex/whitespace/multi-value headers; invalid raw-body types; ArrayBuffer; typed-array offset/length; DataView; exact UTF-8 with composed/decomposed Unicode; unavailable Web Crypto; import/verify exceptions fail closed.
- The test file uses Node's built-in `node:test` and `node:crypto` only for test signing. Runtime verifier has no Node-specific imports and no new dependencies.
- Existing warning: the validation workflow's pinned `actions/checkout@11bd719...` targets Node 20 and GitHub forced it to Node 24. Run succeeded; this unrelated action-pin cleanup is deferred.

## Reuse First

- REUSE native Cloudflare Workers Web Crypto HMAC verification and `node:test`.
- No Octokit or third-party crypto package added.
- No dependency changes.
- No changes to the D1 candidate or any admission/lease code.

## Review, governance and remaining security boundary

- PR #225 remains OPEN / DRAFT / UNMERGED, 3 commits / 3 files, 0 formal reviews at inspection.
- Current default SHA is unchanged.
- Ruleset #26550182 remains active, but required approval count is 0 and there are no bypass actors. Independent review is still absent.
- No separate current-version Zizmor run or external security review was recorded for this PR. Do not treat passing functional tests as security qualification.
- The existing `dangerous-triggers` concern for the old `issue_comment` controller is not modified or resolved by this pure verifier.
- Issue #96 and Issue #140 remain OPEN.

## Metrics / boundaries

| Metric | Pass183 |
|---|---:|
| Runtime files added | 2 |
| Workflow files updated | 1 |
| New dependencies | 0 |
| Local tests | 26 passed / 0 failed |
| Exact-head Actions | 1 run SUCCESS |
| Exact-head HMAC tests | 26 passed / 0 failed |
| Secret values read / created | 0 / 0 |
| GitHub App / webhook configured | NOT RUN |
| Hosted D1 / Queue / Worker operations | 0 |
| Workflow/agent/provider dispatch | 0 |
| Deployments / merges / default branch changes | 0 |
| Newly qualified executors | 0 |
| Time / cost / throughput | NOT MEASURED |

## Decision and next step

The pure HMAC primitive and test integration are VERIFIED on the exact PR HEAD. This does not qualify a live webhook receiver.

Next bounded pass:
1. Review the helper and test contract independently; run current Zizmor/security tooling on the target candidate.
2. Reconcile PR #188/#218 current-base D1 lineage under Issue #140 before any inbox migration.
3. Only after independent review, design the Worker HTTP request boundary that enforces body-size limits, passes raw request bytes, retrieves the webhook secret via Worker binding, validates `X-GitHub-Delivery`, and rejects duplicate/conflicting deliveries.
4. Keep D1 migration 0019, App configuration, Worker secrets, hosted services and dispatch NOT RUN until explicit gates.

## Evidence

- PR #225: https://github.com/VlDMlNSh/developer-cloud-pool/pull/225
- Exact-head Pool Contract Validation run 47081730929: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47081730929
- Issue #96: https://github.com/VlDMlNSh/developer-cloud-pool/issues/96
- Issue #140: https://github.com/VlDMlNSh/developer-cloud-pool/issues/140
- GitHub HMAC verification/vector: https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries
- Cloudflare Workers Web Crypto: https://developers.cloudflare.com/workers/runtime-apis/web-crypto/
- Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
