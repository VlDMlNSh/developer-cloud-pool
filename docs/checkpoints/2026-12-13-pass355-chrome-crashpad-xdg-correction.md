# PASS355 checkpoint — Chrome Crashpad XDG correction

- Date: 2026-12-13
- Current default branch: `Основной` @ `6beda1903ee9246f5928667afd0d686e09c21412`.
- Previous runtime: [49120482984](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49120482984), branch `Основной`, SHA `7cc54f21918acdfd6f21b2cccaef9ac614645340`.
- Runtime result: Chrome 159 installed; Agent Browser doctor 9 pass / 1 warn / 0 fail; direct Chrome SIGTRAP exit 133 and Agent Browser open failed with Crashpad connection reset; teardown succeeded. Snapshot/close not reached.
- SentinelX after teardown: Free, 0 connected, 1 slot available, 7 offline ephemeral records, 3 disabled. No physical host active.
- Diagnosis: install and offline doctor are successful; Chrome itself crashes before DevTools. Missing explicit writable XDG config/cache directories are a supported hypothesis for the exact Crashpad signature; runtime confirmation is pending.
- PR [#275](https://github.com/VlDMlNSh/developer-cloud-pool/pull/275) merged by squash; exact head `96103b9c99bbac37cd4ce17ea5b7c4211ef2e060`; merge SHA `6beda1903ee9246f5928667afd0d686e09c21412`.
- Change: create private mode-0700 service-owned `chrome-config` and `chrome-cache` under `/run/sentinelx-agent-browser`; export `XDG_CONFIG_HOME` and `XDG_CACHE_HOME` to direct Chrome and Agent Browser.
- Exact-head CI 2/2 SUCCESS: runs `49121300546` / job `151102992520`, `49121300549` / job `151102992102`.
- Post-merge validation: run `49121351226` / job `151103148651`: SUCCESS.
- Governance: active ruleset `26550182`; PR required; resolved review threads; 0 approvals; no bypass. PR #275 had 0 reviews and 0 review threads.
- No secret read/write, no sandbox bypass, no permission broadening, no production mutation, no Gemini/Claude, no paid fallback.
- Workflow is manual `workflow_dispatch`; connected GitHub integration has no workflow-dispatch or Actions secret-write action. Runtime after merged correction: NOT RUN.
- Status: code SUCCEEDED; exact-head CI VERIFIED; post-merge validation VERIFIED; Chrome runtime NOT VERIFIED; browser lifecycle NOT VERIFIED; Contour A NOT ACCEPTED; Contour B BLOCKED.
- Next: one new manual runtime dispatch on `Основной` with a fresh one-time enrollment code (the code used by run 49120482984 is consumed); inspect Chrome launch, Agent Browser open/snapshot/close, SentinelX service/capabilities and teardown. Do not ask for repeated runs before analyzing that result.
- Report: [PASS355](../reports/2026-12-13-pass355-chrome-crashpad-xdg-correction.md)
- Workflow: https://github.com/VlDMlNSh/developer-cloud-pool/actions/workflows/sentinelx-ephemeral-runner-dispatch.yml
- Canonical MediaHub map (reference only; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
