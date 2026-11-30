# Pass 145 checkpoint — POSIX process-group teardown and network isolation feasibility (2026-11-30)

## Target, scope and outcome
- Starting PR #188 head: `efd40e46c5d43085da0878109eba1806c0213c7b`.
- Default branch `Основной`: `565404f84b6b86afb4dc2d8fa939341f42df6eca`.
- Bounded scope: close the Pass 144 manifest-test regression, implement POSIX process-group teardown for the synthetic harness, add a descendant-survival test, and evaluate network-deny feasibility on the permitted free GitHub-hosted runner path.
- Code commit: `5605c253a54d7b56c06011b9c442ff78ada5163c`.
- Exact CI merge-result: `bc63a6fd0f6822471685cda038bea20b65dd8515`, merging code head `5605c253a54d7b56c06011b9c442ff78ada5163c` with default `565404f84b6b86afb4dc2d8fa939341f42df6eca`.

## CI verification
Both workflow job logs explicitly checked out merge-result `bc63a6fd0f6822471685cda038bea20b65dd8515`.
- [Pool Contract Validation #46474563078](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46474563078), job `142045116644`: SUCCESS. CLI tests 5/5, contract tests 42/42, synthetic executor harness 7/7. `WORKER_IMPORT_GRAPH=PASS modules=1 edges=0`; `POOL_CONTRACT_VALIDATION=PASS`.
- [Isolated D1 Ledger Proof #46474563100](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46474563100), job `142045115700`: SUCCESS; 9/9 files, 140/140 tests.
- Aggregate observed in separate workflow suites: 54/54 Pool Contract/CLI/harness tests and 140/140 D1 tests. The suites are separate and are not represented as one merged test run.
- The previous Pass 144 Pool Contract failure is recorded: its manifest test expected `MANIFEST_TOTAL_TOO_LARGE`, but per-file validation raised `ARTIFACT_TOO_LARGE` first. Fixed by applying the per-artifact cap independently and then enforcing the manifest aggregate limit.

## Implementation
- Replaced synchronous `spawnSync` runner with asynchronous Node `spawn`, `detached: true` on POSIX, and process-group signals using negative process-group PID.
- On timeout/output overflow, sends SIGTERM to the entire process group and escalates to SIGKILL after 100 ms. The process group is also cleaned after a normal direct-child close to avoid leaving same-group descendants.
- Added a synthetic descendant process that ignores SIGTERM and attempts a delayed marker write. Timeout test verifies the marker is not created after the process-group SIGKILL.
- Process-tree test passed on the Ubuntu 24.04 GitHub-hosted runner, 1 test added; harness now 7/7.
- Windows is explicitly unsupported by this POSIX process-group helper; the test skips Windows. No cross-platform claim.
- Reuse First: Node's built-in `child_process` API already supports detached POSIX process-group creation; no external supervisor dependency was added. Node documentation explains that detached non-Windows children become leaders of a new process group/session and that killing only one child does not kill its descendants: https://nodejs.org/api/child_process.html

## Security limits — not a qualified sandbox
- Process-group teardown covers descendants that remain in the same POSIX process group/session. A child that creates a new session/process group or otherwise escapes that group is not contained by this mechanism.
- No PID namespace, cgroup/systemd scope, container/VM boundary, seccomp/AppArmor profile, CPU/RAM/disk quotas, secret canaries, or cross-tenant isolation was implemented or proven.
- No untrusted model-generated code was run. The harness remains synthetic and is NOT a qualified CODE executor.
- SIGTERM-resistant same-group descendant teardown is VERIFIED only for the tested Ubuntu runner scenario; broad process containment is NOT PROVEN.

## Network-deny feasibility
- Official GitHub documentation states that standard GitHub-hosted runners have public-internet access by default: https://docs.github.com/en/actions/concepts/runners/private-networking
- GitHub's documented managed outbound-network policy path is Azure VNET private networking, available to organization owners on GitHub Team; it is limited to larger GitHub-hosted runners, which are available on Team/Enterprise plans, not the current free-only target:
  - https://docs.github.com/en/organizations/managing-organization-settings/about-azure-private-networking-for-github-hosted-runners-in-your-organization
  - https://docs.github.com/en/actions/concepts/runners/larger-runners
- No default-deny firewall/network namespace was established or tested in this pass. No claim of network isolation is made.
- Decision: standard shared GitHub-hosted runner may continue to be used for credential-free CI/synthetic tests only; it must not be treated as a network-isolated executor for untrusted code. A future executor needs an authorized isolated runtime with an enforced egress policy and positive/negative egress tests. That runtime is not yet selected or qualified.

## Governance and risk refresh
- PR #188 remains OPEN / DRAFT / UNMERGED. No merge or activation.
- Default branch `.github/workflows/next-event-controller.yml`: NOT_FOUND; live owner controller activation NOT RUN.
- Formal PR reviews: 0; inline review threads: 0.
- Active ruleset `#26550182` (`Основной — verified`) requires 0 approving reviews and review-thread resolution. Classic branch protection API reports disabled. Ruleset detail endpoint remains the source for this rule.
- Advisory zizmor v1.33.1 run completed: 7 findings total, 5 suppressed; 0 informational, 1 low, 0 medium, 1 high. Unsuppressed low `adhoc-packages` remains at `.github/workflows/dsh-runtime-evaluation.yml:61`; unsuppressed high `dangerous-triggers` remains at `.github/workflows/next-event-controller.yml:4`. No suppression or false-positive declaration added.
- Per owner sequencing in Issue #96 comment `6974279341`, external/independent review remains deferred until operational readiness. This does not waive final independent qualification before ACCEPTED.
- Gemini roles NOT RUN: default-branch controller is absent and dispatch gates are not qualified. Free model route NOT QUALIFIED; first CODE executor NOT QUALIFIED.

## Metrics and status
- Active engineering time: NOT MEASURED.
- Historical cumulative actual time: NOT MEASURED / NOT RECOVERABLE.
- Remaining estimate: 52–95 focused engineering hours, LOW–MEDIUM confidence; no real runtime qualification gate closed.
- New dependencies: 0. Secrets read: 0. Provider/model calls: 0. Dispatches: 0. Real executor launches: 0. Hosted D1 writes: 0. Paid resources: 0. Deployments: 0. Merges: 0. Production mutations: 0.
- Stage 2/7 VERIFIED for local integration proof; Stage 3 runtime/governance qualification BLOCKED.
- Synthetic process-group teardown: VERIFIED for the tested Ubuntu case; secure executor: NOT QUALIFIED.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.

## Next bounded step / continuation
Design and test a runtime boundary that can enforce both process containment beyond a POSIX process group and network egress deny, without credentials or provider calls. Evaluate existing OS/container isolation primitives and their free/authorized hosting fit before implementation. Do not activate controller, dispatch Gemini, merge, deploy, or start Contour B.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
