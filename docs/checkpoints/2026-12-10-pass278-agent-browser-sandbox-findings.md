# Pass 278 checkpoint — exact-head smoke and sandbox findings

- Tested SHA: `aff2ad612f02570399a93169ea440eba1ba7c2e6`; canonical `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Agent Browser Runner Smoke [48507617583](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48507617583): SUCCESS; job [149017968670](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48507617583/job/149017968670): SUCCESS.
- Standard runner-context local browser control passed; snapshot contained `AGENT_BROWSER_RUNNER_SMOKE_OK`.
- Separate-UID Chromium: UNAVAILABLE, `No usable sandbox!`.
- Network namespace: loopback-only / no default IPv4/IPv6 routes VERIFIED; Chromium inside it UNAVAILABLE with `No usable sandbox!`.
- Unprivileged user namespaces unavailable; bubblewrap absent; cgroup v2 root and subtree control not writable. Passwordless sudo and namespace primitives exist, but no network controls were activated.
- No `--no-sandbox`; no helper activation, package installation, firewall, cgroup, or persistent-state mutation.
- Chrome stable package identified as `google-chrome-stable 159.0.8154.58-1 amd64`, inspected only, not installed. Helper metadata detail not exposed by GitHub API step-summary payload: NOT VERIFIED.
- PR #246 OPEN / DRAFT / UNMERGED; head `aff2ad612f02570399a93169ea440eba1ba7c2e6`; base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; 69 commits / 27 files; mergeable=false; 0 reviews / 0 threads; PR-event CI NOT VERIFIED.
- PR #247 OPEN / UNMERGED; corrective deletion of two docs; 0 reviews; not merged.
- Ruleset 26550182 active; PR required; no bypass; legacy branch protection endpoint reports disabled.
- Gemini roles NOT RUN; controller workflow absent from canonical workflow listing. Claude server 3 NOT VERIFIED.
- Reuse: Vercel Labs Agent Browser Apache-2.0, pinned 0.45.0; no new dependency.
- Actual time NOT MEASURED; no completion percentage inferred.
- Status: smoke diagnostic SUCCEEDED; browser isolation NOT QUALIFIED; Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- Next: select supported sandboxed runtime for free ephemeral runners; no helper privilege changes or `--no-sandbox`; obtain exact-head PR CI and independent review.

Report: [Pass 278 report](../reports/2026-12-10-pass278-agent-browser-sandbox-findings.md)
Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
