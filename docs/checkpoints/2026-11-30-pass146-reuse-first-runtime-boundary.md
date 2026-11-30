# Pass 146 checkpoint — Reuse First runtime-boundary selection (2026-11-30)

## Target and scope
- Target PR: #188, branch `feat/pass124-readonly-owner-next-controller-2026-11-28`, observed HEAD `83aec0211e2df617eb30ac53249e231e2ab96eef`.
- Default branch `Основной` HEAD: `565404f84b6b86afb4dc2d8fa939341f42df6eca`.
- Scope: evaluate mature OSS candidates for process containment plus default-deny network egress under the free GitHub-hosted development constraint. No runtime implementation, provider call, dispatch, deployment or merge.

## Reuse First findings
1. **Bubblewrap** — `containers/bubblewrap`, active upstream; repository metadata reports pushed 2026-11-25, 9.6k stars. Upstream documentation describes unprivileged mount/user/PID/IPC/UTS/network namespaces and seccomp integration. A new network namespace exposes only loopback, which is a promising default-deny primitive. License API metadata returned `NOASSERTION`; inspect the exact LICENSE file and pin an immutable revision before adoption. Candidate: ADAPT, conditional on license and runner capability verification.
   - https://github.com/containers/bubblewrap
   - https://github.com/containers/bubblewrap/blob/main/bwrap.xml
   - https://github.com/containers/bubblewrap/blob/main/README.md
2. **NsJail** — `google/nsjail`, Apache-2.0, active upstream (pushed 2026-11-20; 4.2k stars). Combines namespaces, cgroups/resource limits, rlimits, seccomp-bpf and network isolation. More comprehensive, but greater configuration/build complexity and capability dependencies. Candidate: ADAPT fallback if Bubblewrap alone cannot meet resource/syscall requirements.
   - https://github.com/google/nsjail
   - https://github.com/google/nsjail/blob/master/README.md
3. **gVisor** — application-kernel sandbox with defense-in-depth beyond namespaces/seccomp. Stronger isolation direction but requires runtime/container integration and host compatibility evidence not available in this pass. Candidate: RESEARCH; not selected for the first free-runner prototype.
   - https://gvisor.dev/docs/architecture_guide/intro/
4. **Microsoft MXC** — active MIT-licensed repository (pushed 2026-11-30; 3.2k stars) documents a Bubblewrap backend and deny-by-default egress policy. Useful implementation reference, but the backend/network design needs source-level review and should not be adopted wholesale before threat-model and capability verification.
   - https://github.com/microsoft/mxc
   - https://github.com/microsoft/mxc/blob/main/docs/backends/bwrap/bubblewrap-backend.md

## Decision
- First prototype candidate: Bubblewrap, with network namespace disabled by default (loopback only), minimal read-only filesystem mounts, dedicated unprivileged identity, no secrets, no provider credentials, and bounded process/resource limits where enforceable.
- NsJail is the fallback/comparison if Bubblewrap cannot provide adequate resource/syscall controls on the actual runner.
- gVisor remains a future stronger-boundary option, not a free GitHub runner assumption.
- Do not treat any namespace-only sandbox as a VM boundary. Kernel attack surface remains shared with the ephemeral GitHub runner.
- GitHub-hosted runner capabilities (user namespaces, mount namespace, network namespace, seccomp, cgroups, privileged operations) have NOT been probed. No runtime or network isolation test was run. Do not execute untrusted model-generated code.

## Verification and governance
- PR #188 remains OPEN / DRAFT / UNMERGED; formal reviews 0.
- PR #188 exact-head Pool Contract run #46475031926: SUCCESS; D1 run #46475031957: SUCCESS. Both runs are tied to HEAD `83aec0211e2df617eb30ac53249e231e2ab96eef`. These runs validate the current PR branch; they do not qualify a sandbox.
- Active ruleset #26550182 targets `refs/heads/Основной`, requires a PR and resolved review threads, but requires 0 approvals and no CODEOWNERS review. Independent review remains a separate acceptance gate.
- Default-branch `.github/workflows/next-event-controller.yml` remains NOT_FOUND; live controller activation NOT RUN.
- Secrets read: 0. Provider calls: 0. Dispatches: 0. Real executor launches: 0. Hosted D1 writes: 0. Paid resources: 0. Deployments: 0. Merges: 0.
- Engineering time: not instrumented in this pass. No fabricated active/cumulative hours.

## Status
- OSS evaluation: VERIFIED as a source review only.
- Bubblewrap/NsJail/gVisor runtime fit: NOT VERIFIED.
- Process containment beyond POSIX process groups: NOT VERIFIED.
- Network egress deny: NOT VERIFIED.
- CODE executor: NOT QUALIFIED.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.

## Next bounded pass / continuation
Create a no-secret capability probe on the exact Ubuntu 24.04 GitHub-hosted runner path. It must detect (not assume) availability of user/mount/PID/network namespaces, seccomp, cgroup v2 and required helper binaries; then run only benign synthetic positive/negative network tests inside a candidate Bubblewrap boundary. Record every unavailable capability as BLOCKED; do not silently fall back to host networking. No model/provider calls, credentials, dispatch, production or merge.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
