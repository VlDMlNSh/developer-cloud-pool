# PASS385 — GitHub-hosted runner-only execution architecture
Date: 2026-12-27

## Owner clarification and architecture decision
All Cloud Development Pool executors must run on ephemeral GitHub-hosted Actions runners until remote video/GPU servers are explicitly introduced. The pool must not depend on additional physical hardware, a persistent SentinelX host, a local workstation, or a self-hosted runner for its initial launch.

This is now the execution architecture baseline:
- Control plane: Cloud Pool application/worker and durable admission/ledger services.
- Execution plane: isolated ephemeral GitHub-hosted Actions jobs.
- Executor adapters: Gemini CLI first; then mini-SWE-agent, Aider, OpenHands SDK, Goose and Claude Code + ECC + FCC after compatibility/security/quota qualification.
- State/evidence: durable task/attempt/lease/result records plus GitHub run IDs, immutable source/target SHAs and artifact digests.
- Cleanup: each GitHub-hosted runner is ephemeral; no persistent host enrollment is required for agent execution.
- Future remote GPU/video servers are optional capacity extensions, not a launch dependency.

## Reconciled current state

### Canonical Cloud Pool
- Canonical branch `Основной` remains SHA `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- `.github/workflows/pool-supervisor.yml` blob `3942189fc338b73b39627706ea001e1b87dc0ed8` is a heartbeat-only retired-dispatch check.
- `.github/workflows/pool-worker.yml` blob `6833692c45bbb0b6f7bf31c068a30888c53f5471` is intentionally retired and fails closed.
- Issue #96 remains OPEN/PLANNED. It requires exact owner event provenance, immutable target SHA, source-comment idempotency, durable admission before dispatch and run/result reconciliation.
- There is no current canonical production executor dispatch. No Cloud Pool -> MediaHub Gemini bridge is implemented.

### D1 admission/lease proof candidate
- PR #257 branch: `integration/pass316-d1-ledger-current-base-2026-12-12`; OPEN/DRAFT/UNMERGED.
- Its own description freezes base SHA `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`, behind current canonical SHA `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- PR #257 contains a local-only synthetic D1 proof with migrations 0001–0020 (per its branch README lineage), atomic qualified admission, attested source receipts, lease/fencing, reconciliation and checkpoint metadata. Its worker entrypoint is inert (404), and dispatch/execution remain false.
- Last documented CI in PR #257 body: D1 9/9 files and 144/144 tests on an earlier source head; this is historical branch evidence, not current-canonical integration. The current source branch README was read back; no fresh exact-head CI for its present branch SHA was established in this pass.
- Therefore PR #257 is a useful reuse source, but not a current canonical admission implementation and not permission to dispatch.
- PR #227 is also stale and non-mergeable; PR #217 is stacked on older branches and non-mergeable. Do not merge stale D1 lineage blindly.

### Gemini execution source
- MediaHub controller main blob `7799f0fc713c5bd772ce6820df40a926a83445c8` already dispatches three signed child workflows using GitHub Actions runners.
- Agent 1/2/3 workflows are present and use pinned Gemini CLI action with separate secret references. These references do not prove secret existence, distinct account identities, free-tier status or quota.
- The controller is hard-bound to MediaHub Issue #301, not Cloud Pool Issue #96. Its `/next` event creates MediaHub child runs and PRs; it cannot yet consume a Cloud Pool D1 task envelope.
- The previous no-secret /probe is not a real executor run. No Gemini dispatch was triggered by PASS385.

### GitHub-hosted runner policy
- The persistent SentinelX host inventory and host-enrollment blocker are NOT blockers for the first executor path.
- Use GitHub-hosted runner labels (initially ubuntu-24.04) with bounded timeout, minimal permissions, no persisted checkout credentials, run-scoped temporary directories and post-run cleanup.
- Never route API keys through browser/UI or store provider secrets in Cloud Pool if they currently belong to MediaHub. Keep Gemini credentials in MediaHub Actions until an explicitly reviewed secret-boundary design changes.
- Concurrency and quota controls must be logical per executor/provider account and must not be implemented as key rotation or free-tier evasion.
- Runner availability, GitHub-hosted minutes/quota and repository plan limits must be verified before scaling parallelism; do not assume unlimited free capacity.

## Reuse-first
- REUSE MediaHub Gemini controller and three runner-based Gemini CLI child workflows.
- REUSE Cloud Pool D1 proof PR #257 as source material only after clean-base port and fresh exact-head tests.
- ADAPT the MediaHub controller to accept a signed, task-scoped Cloud Pool dispatch envelope, with explicit allowed source repo/issue/task IDs, immutable target SHA, unique dispatch ID, attempt/lease generation and idempotent result callback.
- BUILD the missing Cloud Pool-to-MediaHub result collector and durable status reconciliation only after D1 proof is integrated on current base.
- DO NOT build a self-hosted executor, SentinelX persistent-host dependency, or physical server requirement for this stage.

## Next implementation slice
1. Port the complete selected D1 proof lineage to a fresh branch created directly from canonical `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`; preserve migration ordering and prove upgrade compatibility.
2. Run exact-head D1 and Pool Contract workflows on the fresh current-base branch. Keep Worker inert and dispatch disabled.
3. Add a GitHub-hosted-runner executor contract with task-scoped envelope, runner identity, timeout, least-privilege permissions and artifact provenance.
4. Adapt MediaHub Gemini controller to validate and consume that envelope; do not reuse Issue #301 as a substitute for Cloud Pool Issue #96.
5. Add idempotent result callback and D1 reconciliation. Only after independent review and gates pass, run one bounded Gemini canary on GitHub-hosted runners.

## Status
- GitHub-hosted runner-only architecture: ACCEPTED as owner-directed architecture decision; implementation NOT VERIFIED end-to-end.
- Gemini workflows on GitHub Actions source: VERIFIED; Cloud Pool task routing: NOT IMPLEMENTED.
- Current-base D1 admission/lease integration: NOT VERIFIED.
- Persistent SentinelX host for executor launch: NOT REQUIRED.
- Real provider inference from Cloud Pool: NOT RUN.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## Evidence
- Cloud Pool Issue #96: https://github.com/VlDMlNSh/developer-cloud-pool/issues/96
- D1 proof candidate PR #257: https://github.com/VlDMlNSh/developer-cloud-pool/pull/257
- Gemini-first FCC candidate PR #287: https://github.com/VlDMlNSh/developer-cloud-pool/pull/287
- MediaHub Gemini route PR #766: https://github.com/VlDMlNSh/mediahub-os/pull/766
- MediaHub canonical map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
