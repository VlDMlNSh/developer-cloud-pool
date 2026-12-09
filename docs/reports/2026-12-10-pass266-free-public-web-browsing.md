# Pass 266 — Free public web browsing profile (2026-12-10)

## Status

**VERIFIED:** bounded public HTTPS navigation and page snapshot on a standard GitHub-hosted runner.  
**NOT RUN:** manual `workflow_dispatch` with an owner-selected URL.  
**NOT IMPLEMENTED:** persistent browser session/service or SentinelX browser host.  
**Contour A:** BLOCKED / NOT ACCEPTED. **Contour B:** BLOCKED.

## Target and scope

- Repository: `VlDMlNSh/developer-cloud-pool`
- Canonical base: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`
- Pass 266 implementation/config SHA: `17091ae302eda13dbf02ca2c8a07ea1b27a07f6c`
- PR #246: OPEN / DRAFT / UNMERGED; head at pass completion: `17091ae302eda13dbf02ca2c8a07ea1b27a07f6c`
- Scope: reusable Agent Browser config + bounded public web workflow + tests and docs.
- No merge, deployment, Cloudflare changes, model/provider calls, task dispatch, billing changes or SentinelX mutation.

## Reuse First

- REUSE upstream Vercel Labs `agent-browser` (Apache-2.0); no custom browser runtime.
- Pin CLI `0.45.0`, managed Chrome for Testing `160.0.8195.19`.
- Reuse upstream controls documented at https://agent-browser.dev/security and https://agent-browser.dev/configuration:
  domain allowlist, action policy, content-boundary markers, and output truncation.
- Use standard GitHub-hosted `ubuntu-24.04`. This repository is public; GitHub documents standard GitHub-hosted runner usage in public repositories as free: https://docs.github.com/en/actions/concepts/billing-and-usage.

## Committed configuration

- `.agent-browser/free-web-surfing.json`
  - `contentBoundaries: true`
  - `maxOutput: 30000`
  - `idleTimeout: 10m`
  - Curated domains: `example.com`, `github.com`, `wikipedia.org`, `developer.mozilla.org`, `cloudflare.com`, `agent-browser.dev`, `stackoverflow.com`, plus explicitly listed subdomains.
  - Search engines are intentionally not included. This is a curated public-domain profile, not unrestricted Internet access.
- `.agent-browser/public-read-only-policy.json`
  - Default deny.
  - Allows navigation, snapshot, click, scroll, wait, read and get categories.
  - Does not allow form fill, eval, upload, download, network routing or state mutation.
  - Link clicks remain enabled for browsing; therefore this is read-focused, not a hard read-only guarantee. No account credentials or authenticated browser state are present.
- `.github/workflows/agent-browser-public-web.yml`
  - Runs on the working branch and exposes manual `workflow_dispatch` input `target_url`.
  - Default smoke URL: `https://example.com/`.
  - Only HTTPS, default port 443; rejects URL credentials, IP-literal hosts, local/internal suffixes and hosts outside the curated allowlist.
  - Performs a DNS check and rejects non-global answers.
  - Agent Browser domain allowlist additionally restricts top-level navigation and sub-resources.
  - Emits an HTML-escaped, bounded snapshot excerpt into the Actions job summary, marked as untrusted page content.
  - Uses an ephemeral runner, sparse checkout of only policy files, and `persist-credentials: false`.
- Checkout action pinned to `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1` (v7.0.1); Node setup action pinned to `820762786026740c76f36085b0efc47a31fe5020`.

## Exact-head verification

Final Pass 266 implementation/config SHA: `17091ae302eda13dbf02ca2c8a07ea1b27a07f6c`.

- Public web browse run [48412354007](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48412354007) — SUCCESS; job `148691502780`.
  - Accepted `https://example.com/` after allowlist and public-DNS checks.
  - Agent Browser opened the real public page and produced a non-empty accessibility snapshot (1,284 characters).
  - Browser closed during cleanup.
- Runner smoke push run [48412354087](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48412354087) — SUCCESS; job `148691615387`.
- Runner smoke PR run [48412367445](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48412367445) — SUCCESS; job `148691348786`.
- Pool Contract Validation [48412366835](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48412366835) — SUCCESS; job `148691195236`; workflow YAML and pool security contracts passed.
- Agent Browser doctor: 8 PASS, 1 optional FFmpeg warning (video recording only), 0 FAIL.
- Exact target browser version: `0.45.0`; Chrome for Testing `160.0.8195.19`.

### Defect found and corrected

Initial public browse run [48411872410](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48411872410) opened Example Domain successfully but failed when the action policy denied a separate `get title` operation. The workflow was corrected to derive its page label from the already-allowed snapshot. Final run #48412354007 then passed on the final configuration SHA. No policy privilege was expanded to fix this.

## Security boundaries and residual risks

- No secrets, credentials, cookies, auth vault, provider API keys or saved sessions accessed.
- No login, form filling, uploads, downloads, evaluation, or state persistence.
- Page text is untrusted; output is bounded and HTML-escaped before being placed in the Actions summary.
- The curated domain list is not an OS firewall. DNS validation is a point-in-time check and cannot independently eliminate DNS-rebinding risk. Stronger egress containment would require host/container/network policy; this pass did not provision one.
- Clicks are permitted for following links and can invoke public-site GET actions. No authenticated identity is attached.
- Manual `workflow_dispatch` with a URL other than the default smoke target remains NOT RUN.
- GitHub-hosted runner and browser session are destroyed at job completion; this is not an always-on browser.

## Governance and executor inventory

- PR #246 remains OPEN / DRAFT / UNMERGED.
- Formal submitted reviews: 0; inline review threads: 0.
- Active ruleset #26550182 applies to `refs/heads/Основной`; PR required, zero required approvals, review-thread resolution required, no bypass actors. No merge performed.
- SentinelX Free: one slot available, zero connected hosts; Mac mini remains OFFLINE, `mh-dev-01` and `mh-dev-02` DISABLED. No slot consumed or reassigned.
- No Gemini dispatch, server-3/Claude activity, deployment, production operation or external compute activation.

## Metrics

- Public web navigation + snapshot: VERIFIED on one synthetic public target.
- Final browser workflow: SUCCESS.
- Runner installation smoke: SUCCESS on push and PR events.
- Contract validation: SUCCESS.
- Failed attempts: one corrected policy mismatch (`get title` denied); no unresolved test failure on final SHA.
- Secrets read: 0.
- Model/provider calls: 0.
- Actual engineering time: not instrumented; no estimate asserted.
- Runner wall time: not reported here; no duration inferred.

## Next step

1. Obtain independent review for PR #246 and review the full combined diff.
2. Run manual dispatch against an owner-selected URL from the curated allowlist; add domains only through reviewed config changes.
3. Continue Contour A qualification. Do not start Contour B before Contour A is ACCEPTED.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
