# Pass 150 — Docker runner boundary probe on GitHub-hosted Ubuntu 24.04

Date: 2026-11-30

## Target and scope
- Contour: A only.
- Target default branch Основной HEAD: 34e8c055d20874966382a9de1b0c4ed341a667d2.
- Implementation branch/head: feat/pass150-docker-runner-boundary-probe-2026-11-30 @ 8f1ff44cb182ac41501dab6a963e3ebde9716c12.
- PR #201: OPEN / DRAFT / UNMERGED; base Основной at the target SHA.
- Exact merge-result checked out by both CI jobs: f7eafe2d0ab7298a7fd41faf991f55592799f143.
- Objective: evaluate the actual GitHub-hosted Ubuntu Docker daemon and a constrained container using only a repository-authored benign synthetic command. No task/model-supplied code was run.

## Reuse First
- Docker Engine/containerd/runc were already available on the GitHub-hosted runner; no daemon installation, reconfiguration, or persistent dependency was added.
- Official Docker CLI documentation supports the controls exercised: --network none, --read-only, --cap-drop, --security-opt no-new-privileges, --pids-limit, memory/CPU limits, and explicit mount configuration.
- Synthetic base image: Docker Official Image Ubuntu 24.04, pinned to amd64 manifest digest sha256:9a04f13b3f80ef056361e30868593b1cfd2279fe19e4081cb93a90bf56819d6a.
- Docker is treated as a low-level container primitive, not a complete hostile-code sandbox.

## Probe implementation
Added:
- .github/workflows/docker-runner-boundary-probe.yml — dedicated workflow definition, contents: read, immutable checkout action SHA, credentials not persisted.
- scripts/docker-runner-boundary-probe.py — read-only daemon inventory and one benign synthetic container test.
- Added a branch-scoped step to existing Pool Contract Validation so the probe runs on the actual PR merge result.

Container configuration checked from docker inspect:
- Network mode none; root filesystem read-only.
- All Linux capabilities dropped; no-new-privileges=true.
- PID limit 32; memory 128 MiB; CPU 0.5.
- User UID/GID 65532:65532 (non-root).
- Private/default PID namespace, not host; privileged mode false.
- Only writable bind mount is dedicated /out synthetic artifact directory; /tmp is isolated tmpfs.
- No Docker socket or host canary is mounted into the container.

In-container synthetic checks:
- Effective capability mask is all zero; NoNewPrivs=1.
- /var/run/docker.sock and /run/docker.sock are not visible.
- Host-only canary path is not visible.
- Temporary filesystem write succeeds; host root filesystem write is denied.
- Synthetic artifact is exported through the explicit output mount and verified by the host probe.

## Live runner observations
- Docker Engine 28.0.4; API 1.48.
- containerd v2.4.2; runc v1.5.3.
- Kernel 7.0.0-1020-azure; storage driver overlay2; cgroup v2.
- Daemon security options: AppArmor, built-in seccomp, cgroup namespace.
- Daemon rootless claim: false. This is a rootful daemon; control of it is host-root-equivalent.
- All 11 declared container configuration checks passed; container exited 0; artifact export PASS.
- Probe structured state: PROBE_PASS_NOT_SANDBOX_QUALIFICATION.

## Verification
- Pool Contract Validation run 46488963121: SUCCESS; job 142096025398; workflow YAML parsed, security contract checks passed, POOL_CONTRACT_VALIDATION=PASS.
- Docker Runner Boundary Probe run 46488963177: SUCCESS; job 142096025522; exact merge-result f7eafe2d0ab7298a7fd41faf991f55592799f143 checked out; all synthetic checks and artifact export passed.
- Exact PR #201 formal reviews: 0; inline review threads: 0.
- D1 suite: NOT RUN (no D1 schema, ledger, or receipt files changed).
- Live task execution / model calls: NOT RUN by design.

## Security and governance limits
- The workflow job itself can access the host Docker daemon. Docker documentation warns that daemon access grants root-equivalent authority on the daemon host. The container's lack of a socket mount does not remove this authority from the workflow job.
- The task container shares the host kernel. These checks do not prove resistance to kernel/runtime escapes, VM-level isolation, or safety for arbitrary untrusted code.
- The runner daemon is not rootless. The probe only demonstrates that the tested Docker controls were applied to this benign container on this specific ephemeral runner image.
- This probe is not authorization to enable task dispatch, execute model-generated code, or merge the PR.
- No secrets were read; no provider/model calls, dispatches, untrusted task code, policy changes, deployments, production writes, merges, or paid resources were used.
- No Docker daemon configuration, AppArmor, seccomp, sysctl, cgroup, or host security policy was changed.
- Ruleset #26550182 was previously observed active for refs/heads/Основной; this pass did not alter governance. Independent security review remains NOT RUN. PR #201 remains Draft/unmerged.

## Decision
- Docker container controls on this runner: VERIFIED for this bounded synthetic test.
- Docker as a hostile-code sandbox: NOT QUALIFIED.
- Rootful daemon trust boundary: BLOCKER if untrusted task code or untrusted job steps can control the daemon.
- Container shared-kernel residual risk: OPEN.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: DEFERRED.

## Next bounded pass
Pass 151: Reuse First and read-only capability survey of stronger isolation options on the same free GitHub-hosted runner, prioritizing gVisor/runsc and whether KVM or hardware virtualization is exposed. Check upstream maturity, license, release provenance, compatibility, and runner capability without changing host policy, installing privileged runtimes, executing untrusted code, or making paid-resource assumptions. Keep Docker as defense-in-depth only until a stronger boundary is proven.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md

## References
- Docker Engine security: https://docs.docker.com/engine/security/
- Protect the Docker daemon socket: https://docs.docker.com/engine/security/protect-access/
- Docker CLI container run reference: https://docs.docker.com/reference/cli/docker/container/run/
- Docker image digest pinning: https://docs.docker.com/reference/cli/docker/image/pull/
- Ubuntu Official Image: https://hub.docker.com/_/ubuntu
