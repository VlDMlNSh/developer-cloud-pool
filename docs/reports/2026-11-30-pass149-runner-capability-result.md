# Pass 149 — Ubuntu 24.04 runner capability result and fail-closed decision (2026-11-30)

## Target and scope
- PR #188, branch `feat/pass124-readonly-owner-next-controller-2026-11-28`.
- PR head: `19ffd48399babc73b8c815a9ca3e0714dac84f0d`.
- Exact PR merge-result checked out by CI: `510d45beeb67e59e5867601c88be13bd2864ffbb` (merge with default `565404f84b6b86afb4dc2d8fa939341f42df6eca`).
- Bounded scope: inspect the already-authorized, credential-free Ubuntu 24.04 capability probe and its exact-head CI; do not execute a sandbox workload when prerequisites are absent.

## Verified runner evidence
- GitHub-hosted image: Ubuntu 24.04.5 LTS, image `ubuntu-24.04`, release `20261122.23.1`.
- Job token permissions observed: Contents: read; Metadata: read. No secret values were accessed.
- User namespace: unavailable; `unshare` failed writing `/proc/self/uid_map` with `Operation not permitted`.
- Combined mount/PID namespaces: unavailable for the same reason.
- Network namespace: unavailable for the same reason.
- Bubblewrap binary: absent.
- cgroup v2: present; controllers include cpuset, cpu, io, memory, hugetlb, pids, rdma, misc and dmem.
- Seccomp status: mode 0, filters 0 (no seccomp filter active for the probe process).
- Egress deny test: NOT RUN by design; probe only.
- Untrusted code executed: false.

## CI evidence
- Pool Contract Validation run [46476432885](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46476432885), job `142051775860`: COMPLETED / SUCCESS. Probe step completed; probe unit tests 2/2; Pool Contract tests 42/42; child execution tests 7/7; workflow syntax and static security checks passed.
- Isolated D1 Ledger Proof run [46476432895](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46476432895), job `142051737484`: COMPLETED / SUCCESS; clean-base Workers-runtime suite 140/140 passed.
- Both workflows checked out exact merge-result `510d45beeb67e59e5867601c88be13bd2864ffbb`. These results supersede the earlier Pass 147 checkpoint saying no run was observed.
- Combined commit-status contexts endpoint returned an empty array; named Actions run/job evidence above is the positive CI evidence. Empty contexts are not treated as a pass.

## Decision
- **Bubblewrap pilot on the standard GitHub-hosted Ubuntu 24.04 runner: BLOCKED.** Required user/mount/PID/network namespaces are denied by the hosted environment and bwrap is absent.
- Do not install Bubblewrap and retry as if installation grants missing kernel capabilities. Do not switch to host networking, nested privileged operations, another runtime, or a paid/self-hosted runner as an implicit fallback.
- No network positive/negative sandbox test was run because the network namespace prerequisite failed. Process containment and egress deny remain NOT VERIFIED.
- This runner profile is CI/synthetic validation only, not a qualified untrusted-code executor.

## Safety, governance and metrics
- No secrets, provider/model calls, dispatch, real executor launch, hosted D1 write, deployment, merge or paid resource use.
- PR #188 remains OPEN / DRAFT / UNMERGED; formal reviews 0; independent security review NOT RUN.
- Default-branch owner /next controller remains NOT FOUND; live controller activation NOT RUN.
- Actual engineering time: NOT MEASURED. Historical cumulative hours: NOT MEASURED / NOT RECOVERABLE.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.

## Next bounded step
Re-evaluate the executor architecture against a runner with a demonstrably available isolation boundary, without provisioning or changing infrastructure. Compare GitHub-hosted supported constraints with a separately authorized owner-controlled sandbox only as a design/qualification path; do not dispatch, run untrusted code, access secrets, or provision paid resources. Bubblewrap on this runner must remain rejected unless the required namespaces become positively available.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
