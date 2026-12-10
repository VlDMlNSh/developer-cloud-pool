# Pass 172 checkpoint — GitHub-hosted runner probe

- Date: 2026-12-01
- Base: `Основной` @ `34e8c055d20874966382a9de1b0c4ed341a667d2`
- PR #224: OPEN / DRAFT / UNMERGED; head `3d6f5e0555247b626d2336f9bd1514dac3524c3c`.
- Runner Resource Probe #46721792130 SUCCESS; job #142908883017.
- Pool Contract Validation #46721792055 SUCCESS; job #142908883784.
- Measured Ubuntu 24.04.5, 4 vCPU, 15 GiB RAM (~14 GiB available), 145 GiB root disk (85–88 GiB free), Node 22.23.5, Python 3.12.3.
- Isolation: /dev/kvm present; bwrap unavailable; user namespaces unavailable; mount namespaces unavailable. KVM presence alone does not prove a microVM executor.
- Contract checks PASS, dispatch gate false. No agent binary, provider SDK, model key or model call.
- Gemini/Claude Code: NOT RUN. Controller/admission/lease gates incomplete. No secrets read, merge, deploy or production writes.
- Next: qualify KVM microVM route without credentials; implement owner-only controller + durable lease/fencing/recovery before any AI agent dispatch.
- Full report: docs/reports/2026-12-01-pass172-github-hosted-runner-probe.md


## Pass 173 — KVM qualification update
- PR #224 head `6d905df79408f65df0e9bcaf28da8ac20a37c99f`; base `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Runner probe #46722543937 SUCCESS; contract validation #46722543970 SUCCESS.
- `/dev/kvm` exists but KVM read/write are both NO for runner user. SVM exposed; sudo available; cgroup v2 controllers present; seccomp inactive/unknown; jailer missing. bubblewrap and namespaces unavailable.
- Firecracker NOT QUALIFIED on standard hosted runner. No permission changes or VM launch attempted.
- Agent dispatch NOT RUN; no secrets/provider calls. Contour A NOT ACCEPTED.
- Next: qualify an explicitly authorized KVM-capable host or choose a supported alternative isolation boundary; retain fail-closed dispatch.
