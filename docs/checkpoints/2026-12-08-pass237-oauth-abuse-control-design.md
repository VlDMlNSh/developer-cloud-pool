# Pass 237 checkpoint — OAuth abuse-control design

Date: 2026-12-08

- Target code stack reviewed: PR #241 HEAD `bc5b79274234cb9e7ff495cb5149519f9a617f5c`; canonical `Основной` remains `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Scope: Reuse First research and bounded implementation design for Pass 236 F-01. No source changes and no tests executed.
- Decision: reuse Cloudflare Turnstile as the pre-state-allocation bot gate; keep the Durable Object's per-client/global limits as final bounded resource guards. Free WAF rate limiting is only a supplementary per-IP speed bump and does not resolve distributed exhaustion.
- Proposed endpoint: same-origin POST `/auth/github/start`; Siteverify server-side, fail-closed, action/hostname allowlist, max token length, timeout, no token in URL/logs. No GET bypass.
- Official Turnstile token constraints: 2,048 max chars, 300-second validity, single-use intent. Siteverify is mandatory.
- Cloudflare Free WAF: one rate-limit rule; path/verified-bot fields; IP counting; 10-second period and mitigation. Not sufficient for F-01.
- Cloudflare read-only zone inventory: 0 visible zones. SentinelX integration inventory: 0. No secrets read; no resource mutation.
- PR #241 remains OPEN/DRAFT, 0 formal reviews. Existing exact-head CI run 48004811736 remains SUCCESS; not rerun here.
- Tests executed: 0. New CI: 0. Code files changed: 0. Independent review: 0. Actual elapsed time: NOT MEASURED.
- F-01 remains OPEN; hosted ingress/hostname/Turnstile widget and secret binding NOT VERIFIED.
- Gemini/Claude NOT RUN. No deploy/merge/provider call.
- Next: authorized Turnstile widget + Worker secret configuration path, then implement and test the POST flow; do not deploy before browser and ingress qualification.

**Contour A: NOT ACCEPTED. Contour B: BLOCKED.**


## Publication record
- Documentation PR: [#242](https://github.com/VlDMlNSh/developer-cloud-pool/pull/242), OPEN / DRAFT; base is the Pass 236 documentation branch, not canonical.
- Initial PR head when opened: `7597f7acab2453abab06dfd3de8b1b9f2485ce22`; final head will be recorded in the Context Window after this checkpoint update.
- PR diff scope verified before publication update: exactly 3 files (report, checkpoint, Context Window), 124 additions, 0 deletions. No code changed.
