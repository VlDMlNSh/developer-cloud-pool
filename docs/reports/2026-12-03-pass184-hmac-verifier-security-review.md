# Pass 184 — HMAC verifier malformed-input hardening and bounded security review

Date: 2026-12-03

## Scope and target

- Repository: `VlDMlNSh/developer-cloud-pool`
- Code PR: [#225](https://github.com/VlDMlNSh/developer-cloud-pool/pull/225)
- Base: `Основной` at `34e8c055d20874966382a9de1b0c4ed341a667d2`
- Pre-pass candidate HEAD: `02293fb58b8cce76dd6289d1a5590ec84bf535ec`
- Final reviewed/tested HEAD: `ca6696838e9644821e95d13eabb52ebfa137b955`
- Bounded scope: source-level review of the pure GitHub `X-Hub-Signature-256` verifier and its tests; correct malformed-call behavior and make test-global cleanup exception-safe.
- Explicit exclusions: no HTTP handler, webhook secret, GitHub App, D1/Queue, OIDC receipt, trigger migration, workflow dispatch, agent/provider calls, deployment, merge or production mutation.

## Finding and change

The review found that `verifyGitHubWebhookSignature(null)` threw during parameter destructuring before reaching its fail-closed checks. The implementation now accepts an `input` parameter, rejects null and non-object input, and encloses property extraction and the complete verification path in a fail-closed `try/catch`. A throwing input getter is also handled as `false`.

The tests now cover null, primitive and throwing-getter inputs. Tests that replace `globalThis.crypto` restore its original property descriptor in `finally`, including when a nested assertion fails.

Unchanged security boundaries:

- HMAC-SHA256 verification still uses Web Crypto `subtle.verify` over the exact caller-supplied bytes.
- The imported HMAC key remains non-extractable and verify-only.
- The helper does not parse request JSON, log inputs, persist state, handle replay, authorize events or dispatch work.
- The caller must enforce an HTTP body-size limit and provide original raw request bytes before decoding or normalization.

## Reuse First

- Reused Cloudflare Workers Web Crypto; no crypto package or runtime dependency added.
- Reused Node built-in `node:test`, `node:assert` and `node:crypto` for test signing.
- Dependency delta: 0.
- Zizmor current official release verified from the upstream GitHub release API as v1.33.1 (published 2026-11-22). The CLI is not installed in the current local environment (`command -v zizmor` returned no executable), and the repository's five workflows at this PR head contain no Zizmor job. A Zizmor scan was therefore **NOT RUN**; no clean Zizmor verdict is claimed. Upstream: https://github.com/zizmorcore/zizmor/releases/tag/v1.33.1.

## Verification

- GitHub Actions exact-head run: [47089268706](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47089268706) — **SUCCESS**.
- Job: `144193550476` — **SUCCESS**.
- HMAC suite: **27 passed, 0 failed, 0 skipped/cancelled**.
- Pool contract validator: `POOL_CONTRACT_VALIDATION=PASS`.
- Workflow YAML parse: **5/5 PASS**.
- Dispatch gate in the validation job: `POOL_DISPATCH_ENABLED=false`.
- Files re-read from final HEAD; source blob `c3b2110bba27c3870bb115b9271fa467fd034f81`, test blob `01e9cf3d8ea15042a91d7147bb49fc8ccbb13f2d`; validation workflow blob `2069784209c43bce71743ec41b4c39d15999d5b3`.
- Non-failing CI warning: pinned `actions/checkout@11bd719...` targets Node 20 and the runner forces it to Node 24. Deferred as unrelated to this change.
- Separate local re-execution of the full suite: **NOT RUN**; the authoritative test evidence for this pass is the exact-head GitHub Actions job.

## Security and governance disposition

- PR #225 remains **OPEN / DRAFT / UNMERGED**, 5 commits / 3 files.
- Formal PR reviews: **0**. Independent security review: **NOT RUN**. Security qualification: **NOT VERIFIED**.
- Ruleset #26550182 is active on `Основной`, has no bypass actors, requires a PR and review-thread resolution, but configures 0 required approvals and no code-owner approval. Project-level independent review remains an outstanding gate even though the ruleset does not enforce it.
- Issue #96 remains OPEN and continues to reject `workflow_dispatch` as command authority. This pass does not alter ingress authority or dispatch.
- Issue #140 remains OPEN; current-base D1 lineage reconciliation remains a prerequisite before any D1 ingress/receipt schema is proposed or deployed.
- Earlier `issue_comment` / Zizmor `dangerous-triggers` findings on the separate legacy controller candidate are not resolved by this pure helper change. No suppression or waiver was added.

## Safety, metrics and status

- Secret values read/created: 0.
- Provider calls, agent dispatches, D1 writes, deployment, merge and production mutations: 0.
- Dependencies added: 0.
- Actual engineering time: NOT MEASURED.
- Executor qualification gained: 0.
- Helper and regression suite: **VERIFIED** at exact tested HEAD.
- Independent security review and overall security qualification: **NOT VERIFIED**.
- Contour A: **BLOCKED / NOT ACCEPTED**. Contour B remains **BLOCKED**.

## Next step

Obtain an independent security review for PR #225 and preserve the fail-closed boundary. In parallel, continue the current-base D1 lineage/file-ownership reconciliation tracked by Issue #140; do not add migration 0019 or a hosted ingress receiver until that authority path is resolved.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
