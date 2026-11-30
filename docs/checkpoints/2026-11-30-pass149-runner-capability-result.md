# Pass 149 checkpoint — Ubuntu 24.04 runner capability result (2026-11-30)

- Target: PR #188, head `19ffd48399babc73b8c815a9ca3e0714dac84f0d`; exact merge-result CI SHA `510d45beeb67e59e5867601c88be13bd2864ffbb`; default `565404f84b6b86afb4dc2d8fa939341f42df6eca`.
- Ubuntu 24.04.5 hosted runner capability probe: user, mount/PID and network namespaces all unavailable (`uid_map: Operation not permitted)); Bubblewrap absent; cgroup v2 present; seccomp mode 0 / filters 0.
- Pool Contract Validation run 46476432885 / job 142051775860 SUCCESS: probe tests 2/2, Pool Contract tests 42/42, child execution tests 7/7, syntax/security checks pass.
- Isolated D1 Ledger run 46476432895 / job 142051737484 SUCCESS: 140/140.
- Egress sandbox test NOT RUN because network namespace unavailable. No untrusted code, credentials, providers, dispatch, hosted D1 writes, deployment, merge or paid resources.
- Decision: Bubblewrap on standard GitHub-hosted Ubuntu 24.04 is BLOCKED; no host-network fallback and no implicit runtime switch.
- PR #188 remains OPEN/DRAFT/UNMERGED; reviews 0; independent security review NOT RUN. Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.
- Actual engineering time NOT MEASURED.
- Next: assess a demonstrably isolated runner architecture without provisioning or running untrusted code.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
