# PASS384 — Gemini-first executor integration audit
Date: 2026-12-27

## Decision and scope
The owner has revised the first-executor priority: Gemini CLI is the first Cloud Pool integration candidate; Claude Code + ECC + FCC follows after the Gemini task/result bridge is proven. This changes sequencing only. It does not relax admission, identity, quota, lease/fencing, security, or governance requirements.

This pass inspected the current Cloud Pool canonical runtime boundary, Issue #96, the MediaHub Gemini controller and child workflows, provider registry, and exact-head CI/review evidence. It did not dispatch an agent or modify production runtime.

## Source evidence

### Existing MediaHub Gemini executor
- Controller: `.github/workflows/gemini-batch-dispatch-controller.yml`, main blob `7799f0fc713c5bd772ce6820df40a926a83445c8`.
- Agent 1: `.github/workflows/gemini-autonomous-engineering.yml`, blob `ed9ae2200debe76e39e3e5dfb5816ba94db3950c`; invokes pinned `google-github-actions/run-gemini-cli@f77273f4c914e4bf38440cf36a0369cb64a37489`, credential reference `GEMINI_API_KEY`.
- Agent 2: `.github/workflows/gemini-agent-2.yml`, blob `fa3b4c407d3c583cbd33133aea89e4bd8a496b69`; credential reference `GEMINI_API_KEY_2`.
- Agent 3: `.github/workflows/gemini-agent-3.yml`, blob `bad0d5baf9b9cf1e8e5d7cdd2ab80f12052b047e`; credential reference `GEMINI_API_KEY_3`.
- Controller enforces trusted `main`, exact SHA, HMAC-signed child dispatch, source-comment idempotency, and a `MEDIAHUB_GEMINI_BATCH_ENABLED=true` readiness flag. Its current issue-comment trigger is hard-bound to MediaHub Issue #301 and its child jobs create PRs in MediaHub.
- The three child workflows are real Gemini CLI workflow implementations in source. Their credential references do not prove secret presence, distinct Google accounts, separate quota domains, billing state, or current live usability.

### Current Cloud Pool boundary
- Canonical `Основной` SHA remains `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- `.github/workflows/pool-supervisor.yml` blob `3942189fc338b73b39627706ea001e1b87dc0ed8` is heartbeat-only and verifies retired legacy dispatch remains disabled.
- Issue #96 remains OPEN/PLANNED. Its admission protocol requires exact owner `/next`, immutable target SHA, source-comment idempotency, durable admission before child dispatch, and run/result reconciliation.
- There is no verified Cloud Pool -> MediaHub Gemini dispatch/result bridge on canonical. The MediaHub Gemini controller does not currently accept Cloud Pool Issue #96 as a task source.
- Do not use the Cloud Pool repository token as cross-repository authority by assumption. A narrow GitHub App installation identity or equivalent explicitly verified cross-repo capability is required.

### Exact-head CI and review evidence
- Cloud Pool PR #287 FCC mock-provider integration: source head `d15ec330f70fdd2d1944085562c87f17fee67390`; run #52157288042 job #161281791156 SUCCESS; Pool Contract Validation run #52157288007 SUCCESS. The test uses a loopback synthetic provider, not a real Gemini provider call. PR has zero formal reviews.
- MediaHub PR #766 Gemini Free Tier FCC route: source head `ae9428e58342a3f6620711d3f80df504fe84ad8f`. Relevant PR workflows completed, but live qualification job #161279534978 was SKIPPED; FCC dispatch gate #161279534455 and bounded worker #161279534754 were SKIPPED. Gemini controller contract validation #52156576884 succeeded, but this was contract validation, not live agent dispatch. PR has zero formal reviews.
- Cloud Pool PR #257 is the latest identified D1 ledger proof integration, updated 2026-12-12, but its stated base is `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`, behind current canonical `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`. It is not evidence that the D1 admission/lease proof is integrated into current canonical.
- Current canonical supervisor/worker remain fail-closed. No dispatch or provider call was made.

## Reuse-first assessment
- REUSE: existing MediaHub Gemini CLI controller and three isolated child workflows; do not rebuild Gemini CLI orchestration.
- ADAPT: create a task-scoped bridge from Cloud Pool admission to the MediaHub executor boundary, with a least-privilege cross-repository identity and return path.
- BUILD: Cloud Pool durable result ingestion/reconciliation and per-executor/provider-account quota ledger only where no current-base qualified implementation exists.
- DEFER: mini-SWE-agent, Aider, OpenHands SDK, Goose and Claude Code until the Gemini vertical slice has end-to-end provenance. Evaluate license, maintenance, runner compatibility, network egress, credential isolation and free-tier constraints before enabling each adapter.
- Local Ollama/GPU remains deferred until an authorized owner-operated remote GPU host exists.

## Security and governance
- No secrets or secret values read, copied, logged or emitted.
- No provider calls, workflow dispatch, deployment, merge or production mutation.
- No evidence that the three Gemini key slots represent three distinct accounts or independent quotas.
- FCC remains a separate follow-up candidate; its AGPL-3.0-only licensing requires review before network-exposed publication/redistribution.
- Active ruleset and independent review remain separate gates; PRs #287 and #766 have no formal reviews.

## Status
- Gemini CLI implementation in MediaHub source: VERIFIED.
- Gemini live agent dispatch in this pass: NOT RUN.
- Cloud Pool owner admission + durable lease/result reconciliation on current canonical: NOT VERIFIED / NOT QUALIFIED.
- Cloud Pool -> MediaHub Gemini bridge: NOT IMPLEMENTED.
- Cross-repository dispatch identity and scope: NOT VERIFIED.
- Provider secret presence, account identity, free-tier eligibility and quota: NOT VERIFIED.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## Next bounded implementation slice
1. Reconcile current-base D1 receipt/lease/fencing proof onto canonical SHA `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`; do not reuse stale stacked branches blindly.
2. Implement a Cloud Pool task-scoped dispatch envelope and a MediaHub-side Gemini bridge that validates source repository/issue/comment, owner provenance, immutable target SHA, one-time dispatch ID and HMAC.
3. Add result callback/collector with artifact digest, child run IDs, attempt/lease generation and idempotent reconciliation.
4. Verify cross-repo token/App permissions metadata-only and keep all Gemini keys in MediaHub Actions.
5. Only after independent review and exact-head CI, enable one bounded Gemini canary. Do not start multiple agents or fan out keys until quota/account identity is proven.

## Evidence references
- Cloud Pool Issue #96: https://github.com/VlDMlNSh/developer-cloud-pool/issues/96
- Cloud Pool PR #257: https://github.com/VlDMlNSh/developer-cloud-pool/pull/257
- Cloud Pool PR #287: https://github.com/VlDMlNSh/developer-cloud-pool/pull/287
- MediaHub PR #766: https://github.com/VlDMlNSh/mediahub-os/pull/766
- MediaHub canonical map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
