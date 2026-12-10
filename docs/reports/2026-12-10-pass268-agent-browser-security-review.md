# Pass 268 — Agent Browser security review and summary hardening (2026-12-10)

## Status

- **VERIFIED:** source-level review of PR #246 browser workflow and configuration; one report-injection hardening change committed and read back.
- **NOT VERIFIED:** CI for the new exact head; the Actions run lookup returned no runs for the new commit at review time.
- **NOT RUN:** independent formal security review, manual workflow_dispatch with an owner-selected URL, adversarial browser E2E, OS-level egress enforcement.
- **BLOCKED:** PR merge/acceptance remains blocked pending independent review, exact-head CI, and governance confirmation.
- **Contour A:** BLOCKED / NOT ACCEPTED. **Contour B:** BLOCKED.

## Target and execution contract

- Repository: `VlDMlNSh/developer-cloud-pool`
- Canonical branch: `Основной`
- Canonical base SHA: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`
- PR: [#246](https://github.com/VlDMlNSh/developer-cloud-pool/pull/246), OPEN / DRAFT / UNMERGED
- Previous head: `eb526ed962fd2bfb6d6e73e8d4e9d1f6c345bca5`
- Pass 268 commit / new PR head: `2b64865561d60858618625db40c2d0be613ba810`
- Changed path: `.github/workflows/agent-browser-public-web.yml`
- Scope: remove page-controlled title interpolation from GitHub Actions Markdown summary; preserve bounded, escaped snapshot excerpt.
- Prohibited: merge, deployment, secret access, provider/model calls, task dispatch, billing changes, SentinelX mutation, authenticated browsing.

## Security review

### Finding addressed

The workflow derived a page title from browser snapshot text and interpolated it into a Markdown bullet in `GITHUB_STEP_SUMMARY`. HTML escaping alone does not neutralize Markdown metacharacters. A hostile page title could therefore alter the rendered report structure.

Change:
- Removed extraction of the page-controlled title.
- Replaced it with a static statement that title text is omitted because page content is untrusted.
- Kept the snapshot excerpt inside a `<pre>` block and HTML-escaped it with `html.escape`.
- Re-read the committed workflow: static title statement present; dynamic `title[:200]` interpolation absent; escaped excerpt present.

### Remaining findings / limitations

1. **DNS time-of-check/time-of-use:** Python validates public DNS answers before Chromium starts, but Chromium performs its own later resolution. This is not an OS-level egress firewall and does not prove resistance to DNS rebinding or a compromised resolver.
2. **No network-layer egress policy:** domain allowlisting is browser-layer containment, not host firewall enforcement.
3. **Navigation remains possible:** action policy allows `click` and `navigate`; this is read-focused browsing, not a hard read-only guarantee. The domain allowlist must remain active for redirects and page subresources.
4. **No authenticated state:** no cookies, credentials, saved profile, uploads, downloads, or form-fill are enabled in the public browsing workflow.
5. **No independent review:** PR #246 has zero formal reviews and zero review threads at this pass.
6. **No new exact-head CI evidence:** workflow-run lookup for commit `2b64865561d60858618625db40c2d0be613ba810` returned no runs; combined status contexts were empty. Treat CI as NOT VERIFIED, not passing.

### Upstream / Reuse First

- **Decision: REUSE.** Vercel Labs Agent Browser, Apache-2.0, pinned in repository workflow to `0.45.0`.
- Official documentation reviewed:
  - https://agent-browser.dev/security
  - https://agent-browser.dev/configuration
- Upstream documentation describes content-boundary markers, bounded output, domain allowlists, and action policies. It also documents limitations of the allowlist and the need for a fresh controllable browser context.
- No custom browser runtime added.
- Targeted web search did not establish a specific Agent Browser CVE affecting the pinned version; this is not an exhaustive vulnerability audit.

## Evidence

- PR #246: https://github.com/VlDMlNSh/developer-cloud-pool/pull/246
- Hardening commit: https://github.com/VlDMlNSh/developer-cloud-pool/commit/2b64865561d60858618625db40c2d0be613ba810
- Previous successful runs on previous head `eb526ed962fd2bfb6d6e73e8d4e9d1f6c345bca5`:
  - Pool Contract Validation: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48412796671
  - Agent Browser Runner Smoke: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48412796961
- Those runs predate the Pass 268 commit and are not exact-head evidence for it.
- Read-back blob for workflow: `6f29a0a74c240366f1ec4d553e0aedbced9ee781`.
- PR #246 re-read: OPEN / DRAFT, head `2b64865561d60858618625db40c2d0be613ba810`, base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`, mergeable metadata true; mergeability does not satisfy review or governance gates.
- Formal reviews: 0. Review threads: 0. Combined status contexts: 0.

## Metrics

- Factually measured implementation time: NOT MEASURED.
- Estimated remaining time: NOT ESTIMATED.
- Files changed in code: 1 workflow.
- CI exact-head: NOT VERIFIED.
- Defects addressed: 1 report-rendering injection risk.
- Open risks: DNS TOCTOU, no host-level egress firewall, click/navigation capability, missing independent review and exact-head CI.
- Qualified executors added: 0.
- Agent dispatch: NOT RUN.

## Next mission

1. Obtain exact-head workflow validation for the new commit.
2. Have an independent reviewer inspect the complete workflow, browser policy and DNS/network boundary.
3. Decide whether a safe host-level egress control is feasible on standard GitHub-hosted runners without paid services or policy bypass. If not, document the residual risk and keep the workflow non-production.
4. Do not merge PR #246 until review, exact-head CI and effective governance are verified.
5. Continue Contour A only; do not start Contour B.
