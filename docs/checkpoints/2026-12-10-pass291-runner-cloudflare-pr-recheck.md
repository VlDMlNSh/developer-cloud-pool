# Pass 291 — runner qualification, PR exact-head and Cloudflare entitlement recheck

Date: 2026-12-10

## Status

- Agent Browser Runner Smoke: **SUCCEEDED** on the latest working-branch HEAD.
- Browser isolation / Chromium sandbox: **NOT QUALIFIED**. The smoke proves local browser control only; prior Pass 283 host-policy evidence still blocks Chromium sandbox qualification.
- Cloudflare Workers plan and Browser Run consumption: **BLOCKED / NOT VERIFIED** because the connected Cloudflare identity lacks Billing Read.
- Contour A: **BLOCKED / NOT ACCEPTED**. Contour B remains **BLOCKED**.

## Execution contract

- Target SHA: `085b6347d533a88fcb5678e0ccea5763018e6381`.
- Scope: read-only verification of canonical and working refs, PR #246 exact-head checks/reviews, Issue #239, Cloudflare account identity and read-only plan/usage/session endpoints.
- Prohibited: secret reads, billing writes, plan changes, production changes, merges, dispatches, paid fallback, relaxing sandbox/security controls, Contour B.

## Verified repository state

- Canonical branch `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Working branch `ops/agent-browser-runner-setup-2026-12-10`: `085b6347d533a88fcb5678e0ccea5763018e6381`.
- Working branch protection API: `protected=false`; no branch protection required checks exposed. Existing active ruleset 26550182 was previously verified; current ruleset re-read in this pass was not performed.
- PR #246 OPEN, DRAFT, UNMERGED; head `085b6347d533a88fcb5678e0ccea5763018e6381`; base SHA `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; 108 commits, 57 changed files; mergeable=false.
- PR #246 formal reviews: 0; review threads: 0.
- Exact commit check-runs: one check, `Install and verify Agent Browser on ephemeral GitHub runner`, SUCCESS. Workflow run `48597195361`, job `149333470656`, completed 2026-12-10 16:49:49Z. No claim of full PR CI: the successful run was a push event; exact-head PR-event CI remains NOT VERIFIED.
- Issue #239 remains OPEN. It tracks OAuth-start distributed exhaustion, missing/test-incomplete browser security headers, and insufficient deterministic Worker/AuthStore integration tests. Its acceptance criteria require exact-head CI and independent security review.

## Cloudflare read-only verification

- Connected profile identity returned by Cloudflare: stable profile ID `user:9ca093e37f1ded64fa12e38f61b9cf8e`. No credential values were read.
- Account listing returned exactly one account in this connection. The account ID is intentionally omitted from this report.
- Read-only GET of account subscriptions and billing usage returned HTTP 403 / Authentication error; API explicitly requires Billing Read. This confirms the current connection cannot verify Workers Free/Paid entitlement or billing usage.
- Read-only Browser Rendering session inventory call returned an empty/un-normalized object; session count is **NOT VERIFIED**, not zero.
- Workers script listing returned an empty result. This does not establish plan tier or product entitlement.
- No billing write, plan mutation, browser-session creation, deployment, secret read or paid fallback was performed.

## Reuse First / Technology Watch

- Continue REUSE of Agent Browser 0.45.0 and pinned Chromium/Chrome tooling already in the working branch; do not replace with a custom browser stack.
- No new dependency was introduced in this pass.
- No new OSS adoption decision; no version update justified by this read-only pass.

## Agent dispatch

- Gemini Agents 1–4: **NOT RUN**; approved controller/gates not demonstrated.
- Claude Code server 3: **NOT VERIFIED**.
- Independent review: **NOT RUN**; PR #246 has no formal review submissions or threads.

## Tests and evidence

- Exact-head Agent Browser Runner Smoke: **SUCCESS** (run 48597195361, job 149333470656).
- Smoke scope includes pinned Node 22, Agent Browser/Chromium install, Google Chrome package metadata inspection, sandbox-helper metadata inspection, read-only runner isolation probe, and local browser control without external network. It does not prove safe sandboxed Chromium execution or a production browser service.
- Full unit/integration/E2E/security suite: **NOT RUN / NOT VERIFIED** in this pass.
- Cloudflare Billing Read gates: **BLOCKED**, observed HTTP 403.
- No code changes or runtime configuration changes.

## Metrics

- Actual engineering time: **NOT MEASURED** (tool wall-clock not recorded as engineering time).
- Completion percentage: **NOT REPORTED**; no defensible system-wide denominator.
- Successful smoke checks: 1 current exact-head check.
- Formal independent PR reviews: 0.
- Known open security qualification issue: #239.
- Critical path: establish a supported, isolated Chromium execution boundary; complete independent review/PR gates; resolve OAuth abuse and response-header/integration-test gaps; verify Cloudflare entitlement through Billing Read or use a separately qualified no-cost route.

## Next mission

1. Keep PR #246 unmerged and draft until the full browser isolation boundary and independent security review are satisfied.
2. Investigate Issue #239 with a bounded, source-backed static review on its current exact PR stack, prioritizing OAuth distributed exhaustion and security-header coverage.
3. Obtain Billing Read-only authorization through the connection UI if Workers/Browser Run entitlement is still required. Do not grant Billing Write.
4. Do not start Contour B.
