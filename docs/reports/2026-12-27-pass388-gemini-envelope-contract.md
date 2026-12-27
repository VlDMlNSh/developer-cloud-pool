# PASS388 — Cloud Pool → MediaHub Gemini envelope contract

Date: 2026-12-27

## Outcome

**VERIFIED — receiver-side signed-envelope contract and exact-head CI.** Implemented a strict, pure-Python HMAC-SHA256 verifier in MediaHub and wired adversarial tests into the existing Gemini workflow contract validation. This is a bounded integration prerequisite, not a live bridge or executor qualification.

## Frozen source state

- Cloud Pool canonical `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Cloud Pool D1 working PR #288 remains OPEN / DRAFT / UNMERGED at `6f9b263d135c217a83770ac7325f56cddd4e6488`; local synthetic D1 proof remains VERIFIED, not QUALIFIED for hosted admission.
- MediaHub canonical `main`: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`.
- MediaHub working branch: `integration/pass388-cloud-pool-gemini-envelope-contract-2026-12-27`.
- MediaHub PR #767: https://github.com/VlDMlNSh/mediahub-os/pull/767 — OPEN / DRAFT / UNMERGED.
- Exact MediaHub PR head: `c1c66d57a71a743c594220abe2a15f98cd509085`.
- Six changed files; 361 additions; no deletions; no new dependencies.

## Reuse First

Reused the existing MediaHub Python unittest/PyYAML contract-validation workflow and its established HMAC-SHA256 convention. No new framework, runtime package, provider adapter or external service.

## Implementation

- Added `scripts/cloud_pool_gemini_envelope.py`, a side-effect-free envelope verifier.
- Added 14 adversarial tests covering valid HMAC, tampering, issuer/audience/repository/Issue #96 pinning, Agent 1 role allowlist, UUIDv4, immutable SHA, lease generation, comment ID, timestamp skew/expiry/TTL, bounded instructions, exact schema, duplicate JSON keys, missing/short key, invalid signature and payload size.
- Added the v1 envelope contract document.
- Added the verifier/test/docs paths to the Gemini controller PR probe path filter and regression coverage.
- Added the new test suite to the existing MediaHub workflow contract validation.
- Contract pins issuer/source to Cloud Pool Issue #96, audience to MediaHub, target repository to Cloud Pool and executor role to Gemini Agent 1. It carries dispatch/task/attempt IDs, lease generation, immutable target SHA and source comment ID.
- Dedicated bridge HMAC key is a separate inter-repository transport credential. It is not a provider key, MediaHub internal child HMAC key or GitHub API token. The key is not provisioned or read in this pass.

## Exact-head CI

All evidence below is for MediaHub PR head `c1c66d57a71a743c594220abe2a15f98cd509085`:

- Gemini workflow contract validation [run 52161413144](https://github.com/VlDMlNSh/mediahub-os/actions/runs/52161413144): SUCCESS. actionlint passed; eight contract-test groups passed, including 14/14 new envelope tests; 67 unit/contract tests across the groups.
- Trusted controller no-secret PR probe [run 52161413198](https://github.com/VlDMlNSh/mediahub-os/actions/runs/52161413198): SUCCESS. PR caller context correctly classified untrusted; probe/assert jobs passed; readiness and dispatch jobs SKIPPED.
- Astra Verify [run 52161413102](https://github.com/VlDMlNSh/mediahub-os/actions/runs/52161413102): SUCCESS.
- AI Factory verification [run 52161413061](https://github.com/VlDMlNSh/mediahub-os/actions/runs/52161413061): SUCCESS.
- Provider contract verification [run 52161413057](https://github.com/VlDMlNSh/mediahub-os/actions/runs/52161413057): SUCCESS.
- Astra Cloud Runtime Validation [run 52161413041](https://github.com/VlDMlNSh/mediahub-os/actions/runs/52161413041): SUCCESS.
- All five required MediaHub ruleset checks are green; the controller no-secret probe is an additional successful check. Active ruleset `26108066` requires strict status checks, PR review-thread resolution, and prohibits deletion/non-fast-forward. Required approving reviews: 0. No bypass actors.

## Security / governance boundary

- No secret values were read, created, copied or logged.
- No Gemini provider call, live runner dispatch, child workflow execution, D1 hosted write, deployment or production mutation.
- The controller no-secret PR probe confirmed the PR workflow ref is untrusted and dispatch remains skipped.
- PR #767 remains Draft; formal reviews: 0. Per owner direction recorded in Cloud Pool Issue #96 comment #6974279341, independent/external review is deferred until the pool can run its own bounded review workflow. Do not misrepresent CI or self-review as independent review.
- The verifier is not wired into the production controller. GitHub App actor/ref gate, Cloud Pool sender, durable admission binding, cross-repository checkout token, child provenance propagation and result reconciliation remain NOT IMPLEMENTED.
- Cloud Pool Issue #96 remains the only admission/control plane. MediaHub is only the Gemini execution boundary; this does not replace Cloud Pool-native admission (consistent with the historical Issue #94 control-plane boundary).
- The current owner direction selects Gemini CLI first, superseding the earlier Claude-first sequencing note in Issue #96. Provider key references remain in MediaHub Actions and were not accessed.

## Metrics

- Files changed: 6.
- Added lines: 361.
- New dependencies: 0.
- New adversarial tests: 14/14 passed.
- Total tests across eight workflow contract groups: 67 passed.
- Exact-head workflow runs: 6 SUCCESS; no-secret dispatch skipped.
- Secret values read: 0.
- Provider calls / live dispatch / production mutations: 0.
- Actual elapsed time: not instrumented.
- Estimate: not assigned.

## Next step

Integrate the verifier into a dedicated trusted-main external-dispatch receiver mode. Require the expected GitHub App actor, main ref, explicit disabled-by-default bridge gate and valid envelope before any child dispatch. Create a Cloud Pool-specific Agent 1 child that checks out the Cloud Pool target SHA with a narrowly scoped token, preserves task/attempt/lease provenance, uses only the MediaHub Gemini provider credential, and emits immutable artifact digests. In parallel, qualify D1 admission and build the Cloud Pool sender. Keep all live dispatch disabled until every admission, identity, quota, security and governance gate passes.

Contour A: NOT ACCEPTED. Contour B: BLOCKED.
