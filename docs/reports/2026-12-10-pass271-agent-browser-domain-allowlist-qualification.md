# Pass 271 — Agent Browser domain-allowlist runtime qualification (2026-12-10)

## Status

- **VERIFIED:** current PR/base refs; exact-head CI; the pinned Agent Browser domain filter rejects a top-level navigation to an off-list hostname; allowed host navigation and bounded snapshot continue successfully; action-policy denials remain in place.
- **NOT VERIFIED:** independent external security review; DNS rebinding resistance; OS/container/network egress enforcement; adversarial redirect-chain E2E beyond the direct off-list navigation probe; manual workflow_dispatch with an owner-selected target.
- **BLOCKED:** PR #246 remains OPEN / DRAFT / UNMERGED; no formal reviews. Contour A remains **BLOCKED / NOT ACCEPTED**. Contour B remains **BLOCKED**.

## Scope and target

Repository: `VlDMlNSh/developer-cloud-pool`

- Canonical branch `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Starting working head: `84dd7f88c1cc19027944d4183037785025b4ba7e`.
- Pass 271 code head: `c09f55a53df543706239c743bf10e80260345745`.
- PR #246: OPEN / DRAFT / UNMERGED; base remains canonical SHA.
- Scope: one narrow workflow-only change that converts the browser-level hostname restriction into an executable regression check. No app/runtime service, provider, Cloudflare or production mutation.

## Reuse First

- REUSE pinned Vercel Labs Agent Browser `0.45.0` (Apache-2.0); no new runtime component.
- Inspected the exact v0.45.0 `cli/src/native/network.rs` implementation and security guide.
- The pinned `DomainFilter::check_url` compares the parsed hostname against the configured exact/wildcard allowlist and returns an error for an unlisted hostname. The v0.45.0 security guide states that navigation and subresource requests to non-allowed domains are blocked, with WebSocket/EventSource and WebRTC caveats/controls.
- The same upstream guide explicitly says the browser allowlist is not an operating-system firewall and recommends host, container or network egress controls when a boundary below the browser process is required.
- Upstream references:
  - https://github.com/vercel-labs/agent-browser/blob/v0.45.0/cli/src/native/network.rs
  - https://github.com/vercel-labs/agent-browser/blob/v0.45.0/docs/content/docs/security.mdx
- Decision: keep REUSE; add an integration-level rejection assertion, do not fork the browser or adopt an untagged upstream build.

## Implementation

Changed only `.github/workflows/agent-browser-public-web.yml`:

- Added `assert_navigation_denied`, which invokes Agent Browser with `open https://iana.org/` under the current curated allowlist.
- The assertion fails if navigation succeeds or if the CLI output does not contain the expected domain-filter denial phrase, `not in the allowed domains list`.
- The existing approved navigation to `https://example.com/` and bounded snapshot runs after the negative test.
- Actions Summary now states that the off-list navigation denial check passed.

Read-back:
- Workflow commit / exact code head: `c09f55a53df543706239c743bf10e80260345745`.
- Workflow blob: `bf5b5fb7ba4add967428f054aeba335351e3219d`.
- The new assertion and summary label were read back from the working branch.

## Exact-head CI and runtime evidence

All four selected GitHub Actions runs report exact head `c09f55a53df543706239c743bf10e80260345745`.

| Workflow | Run / job | Result |
|---|---|---|
| Agent Browser Runner Smoke (push) | [48490400513](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48490400513) / 148959608749 | SUCCESS |
| Agent Browser Public Web Browse (push) | [48490400535](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48490400535) / 148959609099 | SUCCESS |
| Agent Browser Runner Smoke (pull_request) | [48490405309](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48490405309) / 148959624795 | SUCCESS |
| Pool Contract Validation (pull_request) | [48490405322](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48490405322) / 148959625057 | SUCCESS |

Public browse job log confirms:
- `Domain allowlist denial verified: iana.org` — the workflow's check matched the explicit v0.45.0 policy-denial message and confirmed nonzero exit.
- `https://example.com/` passed HTTPS, allowlist and point-in-time public DNS validation.
- Agent Browser opened Example Domain and produced a 1,284-character snapshot.
- Prior action-policy checks still confirmed `click`, `fill`, and `eval` denied.
- Browser session cleanup ran; GitHub Actions terminated the browser/Chrome child processes at job cleanup.

Runner doctor remains 8 PASS / 1 optional FFmpeg WARN / 0 FAIL, with local Chromium control passing. No external provider/model was used.

## Security interpretation and limits

This pass validates the **browser-level** hostname allowlist against one direct off-list navigation. It is not a DNS-rebinding test and does not prove that the browser cannot be induced to connect to a private/non-global IP while retaining an allowlisted hostname. DNS preflight is still point-in-time. It is not an OS firewall, and no network-layer egress firewall or separately enforced proxy was introduced.

Also not tested in this pass:
- full redirect-chain redirection to a non-allowlisted hostname;
- subresource, WebSocket, EventSource, sendBeacon and worker requests to blocked domains;
- DNS changes between preflight and browser resolution;
- egress from non-browser processes;
- adversarial page behavior / security headers / network controls.

The action policy still only exposes `navigate` and `snapshot`; `click`, `fill` and `eval` remain explicitly denied by the previous pass's runtime checks. The workflow remains unauthenticated and does not use cookies, credentials, saved state, form fill, uploads, downloads or persistence.

## Governance and boundaries

- PR #246 remains OPEN / DRAFT / UNMERGED.
- Formal reviews: 0; review threads: 0.
- Active ruleset #26550182 applies to canonical `refs/heads/Основной`; PR required, deletion/non-fast-forward prevented, thread resolution required, bypass actors none, configured approval count 0.
- Dedicated classic branch-protection endpoint remains NOT VERIFIED (integration received 403); ruleset was independently fetched.
- No secrets or token values read; no Gemini/Claude dispatch, provider invocation, deployment, merge, Cloudflare/SentinelX change, production access or billing/resource change.
- No Contour B work.

## Metrics

- Exact-head selected CI: **4/4 SUCCESS**.
- Direct off-list navigation probe: **1/1 denied as expected**.
- Previously established action denials: **3/3**.
- Allowed public page: 1; snapshot: 1,284 characters.
- Formal independent reviews: 0.
- Newly reproduced defects: 0.
- Fact time: NOT MEASURED. Estimate: NOT PROVIDED. Percentage progress is not recalculated because system acceptance spans remote UI, routing, state, quotas, identity isolation, audit and independent qualification.

## Next step

Keep PR #246 Draft. Next bounded pass should assess mature OSS options for runner-level or container-level egress controls (Reuse First), with special care not to break GitHub Actions runner control traffic or allow DNS exfiltration. Choose an implementation only if it can be tested on the ephemeral hosted runner. Independent security review remains a separate gate. Do not merge, enable dispatch or start Contour B.

Canonical MediaHub OS map (reference only; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
