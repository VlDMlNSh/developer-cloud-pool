# Pass 149 checkpoint — capability-probe import isolation and CI reconciliation (2026-11-30)

## Target and scope
- Target PR #188, branch `feat/pass124-readonly-owner-next-controller-2026-11-28`.
- Default branch `Основной`: `565404f84b6b86afb4dc2d8fa939341f42df6eca`.
- Probe implementation: `9699efae9c6caceda3780b99ee11f42060cdf139`.
- Current code/test HEAD after import-isolation regression test: `e0c9bf39ed6a1ffa7827be0e29bbb4758d744f03`.
- Latest observed PR head at checkpoint: `e0c9bf39ed6a1ffa7827be0e29bbb4758d744f03` (verify again before continuation).

## Bounded change
- Added a regression test proving importing `probe-sandbox-capabilities.mjs` does not execute host capability probes or emit output.
- The probe remains diagnostic-only: user namespace, combined mount/PID namespace, network namespace, Bubblewrap binary, cgroup v2 and process seccomp state. Missing facilities are data; no host-network fallback or workload launch is allowed.
- No dependency added, no Bubblewrap binary installed, no egress connection attempted, no untrusted code executed.

## CI reconciliation
- At implementation SHA `9699efae9c6caceda3780b99ee11f42060cdf139`:
  - D1 Ledger run #46476355927: SUCCESS.
  - Pool Contract run #46476355837: CANCELLED before jobs completed. The cancellation is consistent with PR synchronization/concurrency cancellation; it is not a pass.
- At subsequent PR SHA `d5535742139de9d64e12e6073196b1cd320b0b3c`:
  - D1 Ledger run #46476562118: SUCCESS, job #142052193038.
  - Pool Contract run #46476562174: CANCELLED while pending; no jobs were returned.
- At current code/test SHA `e0c9bf39ed6a1ffa7827be0e29bbb4758d744f03`, GitHub returned a queued Freebuff Web check suite but no GitHub Actions run/check run at the time of this report. Exact-head Pool Contract CI: NOT VERIFIED. The new import-isolation regression test has not been observed running.
- Earlier successful Pool Contract #46475031926 applies to pre-probe SHA `83aec0211e2df617eb30ac53249e231e2ab96eef`, not the new probe.

## Governance and limits
- PR #188 remains OPEN / DRAFT / UNMERGED; formal reviews remain 0.
- Active ruleset #26550182 targets `refs/heads/Основной`; PR and review-thread resolution required, approving review count 0, CODEOWNERS review false.
- Default-branch `.github/workflows/next-event-controller.yml` remains NOT_FOUND; live owner controller NOT RUN.
- Runner capability values, Bubblewrap availability, process containment, seccomp/cgroup enforcement and egress deny remain NOT VERIFIED.
- Secrets read: 0. Provider calls: 0. Dispatches: 0. Real executor launches: 0. Hosted D1 writes: 0. Deployments: 0. Merges: 0. Paid resources: 0.
- Engineering time: NOT MEASURED; cumulative actual hours NOT RECOVERABLE.

## Status
- Probe source and workflow wiring: committed.
- Import-side-effect regression test: committed, execution NOT VERIFIED.
- D1 local migration proof: VERIFIED on SHA `d5535742139de9d64e12e6073196b1cd320b0b3c`.
- Pool Contract CI for probe: NOT VERIFIED / cancelled or no run.
- Sandbox/runtime: NOT VERIFIED. CODE executor: NOT QUALIFIED.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.

## Next bounded pass
Obtain a fresh Pool Contract Validation run on the current PR head without immediately superseding the run; inspect the probe output and regression test result. Only then add Bubblewrap installation/provenance and benign egress tests, with a fail-closed gate. No credentials, provider calls, dispatch, merge or deployment.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
