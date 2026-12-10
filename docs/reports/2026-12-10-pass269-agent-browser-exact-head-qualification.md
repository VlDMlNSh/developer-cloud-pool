# Pass 269 — Agent Browser exact-head CI and governance qualification (2026-12-10)

## Status

- **VERIFIED:** current PR head, working ref, canonical base, exact-head push/PR CI runs, workflow job conclusions, active repository ruleset, and zero formal PR reviews/threads.
- **NOT VERIFIED:** independent external security review; exact-head execution of the public-page browsing workflow after the Pass 268 summary-hardening change; OS/network-layer egress enforcement; DNS-rebinding resistance.
- **NOT RUN:** Gemini three-role dispatch, Claude Code, manual owner-selected public URL run, adversarial browser E2E.
- **BLOCKED:** PR #246 remains Draft and unmerged; Contour A remains **BLOCKED / NOT ACCEPTED**. Contour B remains **BLOCKED**.

## Scope and target

Repository: `VlDMlNSh/developer-cloud-pool`

- Canonical branch `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`.
- Verified PR #246 head at the beginning of this pass: `e381c6a8d7c296e4cc780786423d7e85f304887d`.
- PR #246 base SHA: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- PR state: OPEN / DRAFT / UNMERGED; 18 commits; 11 changed files; +1,228 / 0 deletions at read time.
- Scope: evidence reconciliation and qualification only. No runtime code/config mutation in this pass.

## Exact-head CI evidence

All three Actions runs below report the same target SHA `e381c6a8d7c296e4cc780786423d7e85f304887d`.

| Run | Event | Result | Job |
|---|---|---|---|
| [48413981789 — Agent Browser Runner Smoke](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48413981789) | push | SUCCESS | 148697014225 |
| [48413991404 — Agent Browser Runner Smoke](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48413991404) | pull_request | SUCCESS | 148697053242 |
| [48413991525 — Pool Contract Validation](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48413991525) | pull_request | SUCCESS | 148696968558 |

The runner smoke installed pinned Agent Browser and Chromium, loaded its core skill, executed the browser doctor, and passed a local Chromium DOM-control test. It did not navigate to an external site. Pool Contract Validation passed worker-dispatch-disabled, YAML syntax, and pool security-contract checks.

The combined legacy commit-status endpoint returned an empty status-context list. The Actions run/job objects above are the positive CI evidence; an empty combined status list is not itself a failure.

**Important boundary:** these runs qualify the runner bootstrap and pool contracts, not the public internet browsing workflow itself. The public-page workflow is triggered by matching push paths or manual dispatch, not by `pull_request`; no evidence was found in this pass that it ran against the post-Pass-268 code revision. The earlier Example Domain public browse run `48412354007` is historical evidence for the earlier configuration, not exact-head evidence for `e381c6a...`. Manual `workflow_dispatch` with an owner-approved URL remains NOT RUN.

## Governance, reviews, and refs

- Repository default branch: `Основной`.
- Working branch ref resolved to `e381c6a8d7c296e4cc780786423d7e85f304887d`.
- Canonical branch ref resolved to `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Active repository ruleset `#26550182`, `Основной — verified`, targets only `refs/heads/Основной`.
- Ruleset prevents deletion and non-fast-forward updates; requires changes through a pull request; requires review-thread resolution; has no bypass actors. Required approving review count is **0**. Thus the ruleset does not itself enforce an approval.
- PR #246 has **0 formal reviews** and **0 review threads**. It remains Draft.
- The dedicated branch-protection endpoint returned HTTP 403 `Resource not accessible by integration`; the active ruleset was independently readable. Traditional branch-protection details beyond the ruleset remain NOT VERIFIED.

Other open Cloud Pool work remains outstanding, including older Draft PRs (for example #243 and #244) and open governance/security issues (including #1 and #239). This pass does not claim the broader Cloud Pool system is accepted merely because the browser PR CI is green.

## Static security review notes

Read-back of current files confirmed:

- Agent Browser `0.45.0` is pinned; the GitHub Actions actions referenced by the two browser workflows use full commit SHAs.
- Public web job requests `contents: read`, checks out only two policy files with `persist-credentials: false`, and runs on an ephemeral `ubuntu-24.04` hosted runner.
- Public browsing requires HTTPS on port 443, disallows URL credentials, IP-literal targets and local/internal hostname suffixes, checks the curated hostname allowlist, and rejects any DNS answer that is not global.
- DNS validation is a point-in-time check; Chromium resolves again. No host firewall/egress policy is present in this workflow. DNS TOCTOU/rebinding and network-layer egress are therefore NOT VERIFIED.
- The action policy defaults to deny but permits `click`; navigation can be interactive and is not a strict read-only guarantee. Do not represent this as a sandbox or as a safe authenticated browser.
- The workflow does not provide cookies, saved browser state, form-fill, upload/download or arbitrary evaluation. The output excerpt is HTML-escaped inside a `<pre>`, and the page-controlled title interpolation removed in Pass 268 remains absent.
- The smoke job uses no external website and has empty GitHub Actions permissions. The public-web workflow has `contents: read`; it does not establish a persistent browser service or remote user UI.

No new vulnerability was independently reproduced in this pass. This was an internal static/read-back review, **not** an independent security review.

## Reuse First

No new runtime implementation was introduced. Existing upstream Vercel Labs Agent Browser remains reused under its Apache-2.0 license, pinned to `0.45.0`. No custom browser runtime was built.

## Actions and boundaries

- No secrets, tokens, account identifiers, or credential values were read.
- No workflow dispatch, Gemini/Claude dispatch, provider/model invocation, merge, deploy, Cloudflare resource mutation, SentinelX change, or billing/resource change.
- No Contour B work.
- No code/config change in the qualification scope; only the evidence report/checkpoint/Context Window are updated.

## Metrics

- Exact-head CI: 3/3 selected runs SUCCESS (2 smoke, 1 contract validation).
- Formal reviews: 0; review threads: 0.
- Defects newly reproduced: 0.
- Unresolved security/qualification gaps: at least 4 (external independent review; exact-head public browse; DNS/egress enforcement; adversarial browser E2E).
- Fact time: NOT MEASURED. Estimate: NOT PROVIDED. No progress percentage is claimed because the acceptance denominator spans UI, routing, state, quota, isolation, audit and independent qualification, not this PR alone.

## Next step

Keep PR #246 Draft. Obtain an independent security review and run the public-page workflow on the current, reviewed head with a narrowly approved public target. Before any browser worker is treated as a trusted executor, resolve the DNS/egress boundary and explicitly decide whether link/button clicks are permitted. Then re-check exact-head CI, reviews, ruleset and provenance. Contour A acceptance remains blocked until the complete acceptance criteria are evidenced.

Canonical MediaHub OS map (reference only; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
