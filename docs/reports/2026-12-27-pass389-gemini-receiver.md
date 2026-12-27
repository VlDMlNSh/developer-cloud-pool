# PASS389 — Cloud Pool → MediaHub Gemini Agent 1 receiver — 2026-12-27

## Status

- Receiver implementation: **VERIFIED** at the workflow-contract and exact-head CI level.
- End-to-end Cloud Pool sender/admission: **NOT IMPLEMENTED**.
- Receiver operational configuration: **BLOCKED / NOT VERIFIED**; fail-closed gates and required credentials are not configured or verified.
- Gemini provider execution and live workflow dispatch: **NOT RUN**.
- Contour A: **NOT ACCEPTED**. Contour B: **BLOCKED**.

## Target refs and scope

- Cloud Pool canonical `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Cloud Pool D1 proof PR #288: `6f9b263d135c217a83770ac7325f56cddd4e6488`, OPEN/DRAFT/UNMERGED; synthetic proof only.
- MediaHub canonical `main`: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`.
- MediaHub bridge PR #767: `7304f3877c33984f806535cca5d93fd0fe4c2efc`, OPEN/DRAFT/UNMERGED.
- Work was limited to receiver implementation, security contracts, trigger coverage, and bridge documentation. No canonical branch was modified.

## Reuse First

- Reused the existing strict HMAC-SHA256 envelope verifier from PASS388.
- Reused the pinned official `google-github-actions/run-gemini-cli` action and the existing MediaHub Gemini provider-secret boundary.
- Reused pinned `actions/checkout`, Python 3.12, PyYAML, unittest, and actionlint.
- No new third-party dependencies and no new provider route.

## PASS389 implementation

Added in MediaHub PR #767:

1. `.github/workflows/cloud-pool-gemini-receiver.yml`
   - Dedicated `workflow_dispatch` receiver for Cloud Pool Issue #96 envelopes.
   - Runs only on trusted MediaHub `main`.
   - Fail-closed unless `CLOUD_POOL_GEMINI_BRIDGE_ENABLED=true`, the configured `CLOUD_POOL_GEMINI_BRIDGE_ACTOR` is non-empty, and both `github.actor` and `github.triggering_actor` match it exactly. A second mandatory gate requires `MEDIAHUB_GEMINI_FREE_TIER_CONFIRMED=true`; the model is hard-pinned to `gemini-3.5-flash-lite`, with no caller override or paid fallback.
   - Verifies the envelope before mapping Cloud Pool checkout or Gemini provider credentials.
   - Checks out Cloud Pool at the envelope-pinned full commit SHA with a separate `CLOUD_POOL_GITHUB_TOKEN`.
   - Runs exactly the Gemini Agent 1 task on a GitHub-hosted ephemeral runner, using MediaHub's `GEMINI_API_KEY`; artifact upload is enabled.
   - The Cloud Pool token and Gemini provider key remain separate.

2. `scripts/cloud_pool_gemini_receiver.py`
   - Verifies actor, repository/ref and signed envelope.
   - Exposes only immutable target SHA, dispatch/task/attempt/lease provenance and bounded task instructions as workflow outputs.
   - Does not access network, provider APIs or credentials beyond the supplied HMAC key.

3. `tests/test_cloud_pool_gemini_receiver_contract.py`
   - Static security checks for trusted ref, actor gate, fail-closed enablement, verification-before-credentials, immutable checkout, provider-key separation and provenance forwarding.

4. Updated controller PR path filter and regression coverage so receiver changes trigger the existing no-secret PR probe. Updated the bridge architecture contract.

## Exact-head verification

MediaHub exact head: `7304f3877c33984f806535cca5d93fd0fe4c2efc`.

- Gemini workflow contract validation [run 52163744254](https://github.com/VlDMlNSh/mediahub-os/actions/runs/52163744254): **SUCCESS**. actionlint passed; nine unittest groups, 76 tests total. New receiver contract suite: 9/9 (including signed-envelope entrypoint execution); signed envelope suite: 14/14.
- Gemini controller no-secret PR probe [run 52163744057](https://github.com/VlDMlNSh/mediahub-os/actions/runs/52163744057): **SUCCESS**. PR classified untrusted; probe/assert passed; no readiness or dispatch.
- Astra Verify [run 52163744072](https://github.com/VlDMlNSh/mediahub-os/actions/runs/52163744072): **SUCCESS**.
- AI Factory verification [run 52163744058](https://github.com/VlDMlNSh/mediahub-os/actions/runs/52163744058): **SUCCESS**.
- Provider contract verification [run 52163744045](https://github.com/VlDMlNSh/mediahub-os/actions/runs/52163744045): **SUCCESS**.
- Astra Cloud Runtime Validation [run 52163743999](https://github.com/VlDMlNSh/mediahub-os/actions/runs/52163743999): **SUCCESS**.
- All five required MediaHub ruleset checks green on the exact head. Active ruleset: `26108066`.
- Formal PR reviews: 0. PR #767 remains Draft and unmerged.

## Security and operational boundaries

- No secret values were read, created, or copied.
- No provider API call, live workflow dispatch, Cloud Pool sender, hosted D1 write/migration, deployment, merge or production mutation occurred.
- The receiver is intentionally inert until its repository variables and secrets are provisioned by authorized governance:
  - Variables: `CLOUD_POOL_GEMINI_BRIDGE_ENABLED`, `CLOUD_POOL_GEMINI_BRIDGE_ACTOR`, `MEDIAHUB_GEMINI_FREE_TIER_CONFIRMED`.
  - Secrets: dedicated `CLOUD_POOL_GEMINI_BRIDGE_HMAC_KEY`, separate narrowly scoped `CLOUD_POOL_GITHUB_TOKEN`; existing MediaHub `GEMINI_API_KEY` remains provider-only.
- No actor identity, secret presence, token scopes, free-tier quota or provider workability has been verified.
- Cloud Pool still must implement trusted Issue #96 owner-comment admission, durable D1 admission/lease/fencing, idempotent sender, receiver invocation and result reconciliation. No run/job/artifact digest is yet reconciled into Cloud Pool state.
- Independent security qualification remains outstanding; CI is not independent review. Owner's prior deferral in Issue #96 comment #6974279341 remains recorded.

## Metrics

- Files added: 3 (receiver workflow, receiver entrypoint, receiver contract tests).
- Existing files updated: 3 (workflow validation, controller trigger filter, trigger coverage tests) plus bridge contract documentation.
- New third-party dependencies: 0.
- Exact-head tests: 76 PASS (9 unittest groups; receiver suite 9/9; envelope suite 14/14); actionlint PASS; six exact-head workflow runs SUCCESS (five required checks plus no-secret probe).
- Provider calls / live dispatches: 0.
- Secret values read: 0.
- Elapsed wall-clock time: not independently measured; no time estimate is asserted.

## Next bounded pass

Implement the Cloud Pool sender only after current-base D1 admission and Issue #96 owner-authentication/idempotency/lease semantics are verified. Sender must call only the fixed MediaHub receiver on `main`, pin the immutable target SHA, sign the exact envelope, reconcile ambiguous dispatch outcomes, and persist receiver run/job/artifact digests. Keep receiver gates disabled until independent security review and credential/quota governance pass.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
