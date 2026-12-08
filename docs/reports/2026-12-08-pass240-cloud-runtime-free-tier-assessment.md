# Pass 240 — Cloud Runtime Foundation: free-tier and deployment readiness

**Date:** 2026-12-08  
**Status:** VERIFIED for source/config inspection and public pricing research; account entitlement NOT VERIFIED; deployment BLOCKED.  
**Canonical target SHA:** `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`  
**Working branch:** `docs/pass239-cloudflare-hosted-readiness-2026-12-08` (documentation-only PR #244)

## Mission contract

Determine whether the existing Jarvis Cloud Core can be deployed as a preview-only Worker using genuinely free Cloudflare services, inspect existing code/configuration and current resource inventory, and document a safe next action. No production operation, secret read, resource creation, deployment, provider inference, Gemini dispatch, or Contour B work.

## Repository and governance state

- Canonical branch `Основной` HEAD: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- PR #244 (documentation branch) OPEN/DRAFT, no formal reviews; exact-head check-runs query at prior head returned zero.
- PR #243 (OAuth + Turnstile implementation) OPEN/DRAFT, head `a3dfee6c8eeaf334e91780caaf25fbcc6cb782bd`; exact-head CI run [48069928064](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48069928064) SUCCESS.
- PR #241 adds Workers Runtime HTTP integration tests. Both #241 and #243 are unmerged branches; tests use synthetic/local workerd bindings, not live Cloudflare resources.
- Default branch still has no approved Gemini batch dispatch controller workflow. Gemini agents NOT RUN.

## Cloudflare inventory and account entitlement

Read-only inventory reconfirmed one connector-visible account, one Pages project, zero Worker Scripts, zero Durable Object namespaces and one D1 database named `developer-cloud-pool-preview`. Latest Pages deployment is PREVIEW/SUCCESS, not the Jarvis Worker runtime.

Read-only account subscription and billing usage API calls returned HTTP 403 Authentication error. Therefore this connector cannot verify the account's actual Workers subscription or current billing usage. No inference is made from the existence of API credentials or the Pages project. No resource was created or deployed.

## Existing runtime implementation (PR #243 feature branch)

Inspected `cloudflare/jarvis-core/wrangler.jsonc`, `package.json`, `README.md`, and `src/server.ts` on `feat/pass238-turnstile-oauth-gate-2026-12-08`.

- Worker name: `jarvis-cloud-core`; entry point `src/server.ts`.
- SQLite-backed Durable Object classes: `ChatAgent` and `AuthStore`, migrations `v1` and `v2`.
- Workers Static Assets binding: `ASSETS`.
- Remote Workers AI binding: `AI`.
- Model candidate: `@cf/zai-org/glm-4.7-flash`.
- Required owner OAuth and Turnstile settings are not configured.
- No D1 binding exists in the inspected Wrangler configuration. The currently visible D1 preview database is not wired into this runtime.
- README explicitly marks the code NOT CONFIGURED, NOT LIVE-TESTED, NOT DEPLOYED and NOT QUALIFIED. Runtime tests use synthetic values and local workerd.

## Free-tier compatibility research

Official Cloudflare documentation reviewed on 2026-12-08:

| Service | Free allocation / relevant constraint | Design implication |
|---|---|---|
| Workers | 100,000 requests/day; 10 ms CPU/request; 50 external subrequests/request | Keep HTTP handlers bounded; offload durable state and model waits |
| SQLite Durable Objects | Available on Free; 100,000 requests/day; 13,000 GB-s/day; 5 GB account storage | Existing AuthStore/ChatAgent approach fits initial low-volume runtime; quotas must be observed |
| Workers AI | 10,000 Neurons/day free; GLM-4.7-Flash listed as free-plan available | Keep explicit daily cap; no paid fallback; fail closed at exhaustion |
| D1 | 5 million row reads/day; 100,000 row writes/day; 10 DBs and 500 MB/database on Free | Existing preview DB is not needed by current Jarvis slice absent a separate task-ledger contract |

Sources: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [Durable Objects limits](https://developers.cloudflare.com/durable-objects/platform/limits/), [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [Workers AI model availability changelog](https://developers.cloudflare.com/changelog/post/2026-07-28-models-require-workers-paid/).

These are public plan ceilings, not proof of this account's active plan or available remaining quota. Account-specific billing endpoints were inaccessible (403), so resource creation/deployment remains blocked until a no-charge route is confirmed.

## Reuse First decision

**REUSE/ADAPT:** the existing Cloudflare Workers + SQLite Durable Objects + Workers AI design on PR #243 branch. It already contains the first chat/auth vertical slice and local runtime tests. Do not add a second orchestration framework now.

**Do not bind D1 yet:** current code uses Durable Object SQLite; no D1 binding or task-ledger schema exists in the inspected Wrangler configuration. Keep the existing D1 preview database untouched until a separate authoritative data contract justifies it.

No new dependencies or external OSS components were introduced.

## Pass result

- Source/config inspection: VERIFIED.
- Public free-tier research: VERIFIED.
- Actual account plan/billing: NOT VERIFIED (403).
- Worker/DO resources: 0 observed.
- Deployment: NOT RUN (blocked by account entitlement uncertainty and missing OAuth/Turnstile configuration).
- Gemini dispatch: NOT RUN (approved controller absent on canonical branch).
- Code changes: 0; documentation only.
- Secrets read: 0; production mutations: 0.

## Next mission

1. Resolve account-level Workers plan/billing visibility without exposing credentials; verify the account is on the free tier and no paid subscription or charge path can be activated.
2. Prepare a dedicated preview-only deployment contract from the exact PR #243 head, including explicit resource bindings, DO migrations, hostname, OAuth and Turnstile configuration, rate/usage limits, rollback and teardown procedure.
3. Obtain independent security review on the final exact source SHA.
4. Only after the above gates, deploy preview Worker and run live HTTP/OAuth/Turnstile/DO recovery tests. Keep model inference disabled until the Workers AI free quota and selected model availability are checked.
5. Restore the approved Gemini controller through a reviewed PR before any agent dispatch.

**Conclusion:** the code path and public free-tier design are plausible, but this Cloudflare account's plan and billing status could not be verified. No resource was created. Contour A remains NOT ACCEPTED; Contour B remains BLOCKED.
