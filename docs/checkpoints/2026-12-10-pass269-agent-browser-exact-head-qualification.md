# Pass 269 checkpoint — Agent Browser exact-head qualification (2026-12-10)

- Canonical Cloud Pool `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`.
- PR #246 head verified at pass start: `e381c6a8d7c296e4cc780786423d7e85f304887d`; PR base is canonical SHA.
- PR #246: OPEN / DRAFT / UNMERGED; 18 commits; 11 files; +1,228 / 0 at read time.
- Exact-head push smoke `48413981789` / job `148697014225`: SUCCESS.
- Exact-head PR smoke `48413991404` / job `148697053242`: SUCCESS.
- Exact-head Pool Contract Validation `48413991525` / job `148696968558`: SUCCESS; dispatch-disabled, YAML and security contract steps passed.
- Active ruleset `#26550182` confirmed on `refs/heads/Основной`: PR required; deletion/non-fast-forward prohibited; review threads must be resolved; bypass actors none; required approvals = 0.
- PR reviews = 0; review threads = 0. Dedicated branch-protection endpoint returned 403, so legacy branch-protection details remain NOT VERIFIED.
- The above CI qualifies runner setup and contract checks, not the actual external public-page workflow. Exact-head public browse/manual dispatch remains NOT RUN / NOT VERIFIED.
- Remaining risks: DNS TOCTOU/rebinding; no OS-level egress firewall; click remains allowed, so policy is not strict read-only; no adversarial browser E2E; independent review NOT RUN.
- Agent Browser 0.45.0 reused (Apache-2.0). No runtime code/config changes in this pass.
- No secrets, task dispatch, provider calls, merge, deployment, Cloudflare/SentinelX mutation or billing changes.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.
- Detailed report: [Pass 269 report](../reports/2026-12-10-pass269-agent-browser-exact-head-qualification.md).
- Next: external independent security review; run bounded public-page workflow on reviewed head; resolve network-egress and click policy before promoting browser to trusted executor.
