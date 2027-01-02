# PASS435 checkpoint — isolated browser lifecycle evidence reconciliation (2027-01-01)

- Status: evidence reconciliation SUCCEEDED; exact-head CI VERIFIED; Contour A NOT ACCEPTED; Contour B BLOCKED.
- Frozen target PR #305 HEAD: `93a94f8c6b3140bf41f00ba0da51c707ed55a933`.
- Canonical `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Exact-head workflow run [53193283410](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53193283410): SUCCESS.
- Jobs: validator `164723362844` SUCCESS; trusted event/run proof `164723363034` SUCCESS; isolated browser lifecycle `164723363043` SUCCESS.
- Agent Browser `0.45.0`, Chrome `159.0.8154.112`, ephemeral Ubuntu 24.04 runner, dedicated unprivileged `sentinelx` user, isolated HOME/state/socket paths.
- Offline doctor: 8 PASS, 0 FAIL, 1 optional ffmpeg warning. Headless launch 2.22s; about:blank open, non-empty snapshot, URL assertion and close all PASS.
- Narrow AppArmor profile used; global AppArmor and Chrome sandbox remained enabled. Temporary user/files cleaned up.
- This is not proof of an online/persistent SentinelX host, remote browser service, deployed UI, task executor, model routing, quota enforcement or durable pool state.
- Ruleset #26550182: PR required; 0 approvals and 0 required reviewers. PR #305 has 0 formal reviews; no reviewer requested or added in this pass.
- No secrets/provider credentials read, provider calls, dispatch, D1 writes, deployment or merge.
- Reuse First: existing pinned Agent Browser CLI; no new dependencies.
- Actual/estimated engineering time: NOT RECORDED.
- Report: [PASS435](../reports/2027-01-01-pass435-browser-lifecycle-evidence.md).
- PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/305
- Context Window: ../context/GITHUB-CONTEXT-WINDOW.md
- MediaHub canonical map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
- Next: inspect the remaining F-02 provenance/attestation consumer boundary and select one bounded code-level qualification step; keep dispatch disabled.
