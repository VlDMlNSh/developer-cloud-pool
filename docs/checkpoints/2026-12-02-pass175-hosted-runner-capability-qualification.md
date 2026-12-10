# Pass 175 checkpoint — hosted runner capability qualification

- Date: 2026-12-02
- Target Cloud Pool SHA: 34e8c055d20874966382a9de1b0c4ed341a667d2
- Working documentation branch: docs/next-agent-pool-operating-model-2026-12-01
- PR #219 remains OPEN / DRAFT / UNMERGED.
- Runner probe PR #224 head: 6d905df79408f65df0e9bcaf28da8ac20a37c99f.
- Exact-head Runner Resource Probe run 46722543937 / job 142911586219: SUCCESS.
- Exact-head Pool Contract Validation run 46722543970 / job 142911586493: SUCCESS.
- Measured: Ubuntu 24.04.5, 4 vCPU, 15 GiB RAM, 84.69 GiB free workspace, cgroup v2 present.
- Isolation blockers: /dev/kvm present but unreadable/unwritable; Firecracker jailer absent; bubblewrap unavailable; user and mount namespaces unavailable; Seccomp INACTIVE_OR_UNKNOWN.
- Disposition: GitHub-hosted runner is usable for bounded CI/read-only work but NOT QUALIFIED for the tested microVM or bubblewrap sandbox profiles.
- No secrets, providers, Gemini dispatch, merge, deployment, or production operations.
- Actual time NOT MEASURED; no new tests or dependencies.
- Next: reconcile owner /next controller PR stack onto current default and remediate the HIGH Zizmor dangerous-triggers finding before any activation.
- Contour A NOT ACCEPTED; Contour B BLOCKED.
