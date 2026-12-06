# Pass 217 — Jarvis Cloud Core first vertical slice

Date: 2026-12-07  
Status: **VERIFIED code/build/tests/dependency audit on code head; NOT DEPLOYED; Contour A NOT ACCEPTED.**

## Target and scope

- Canonical baseline: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Working branch: `docs/pass214-cloud-pool-runtime-secrets-audit-2026-12-07`, existing draft PR #236. The PR base remains canonical.
- Target at implementation start: `6d010ffc74b7778800dcd9ac8037da04c7b25084`.
- Scope: deliver one chat-only cloud vertical slice and an automated PR build/security pipeline. Do not deploy, call models, enable dispatch, access secrets, or begin Contour B.

## Reuse First and dependency correction

The official Cloudflare Agents Starter is MIT-licensed and provides the appropriate React + Agents SDK starting point. However, its checked-in dependency manifest/lock at the inspected upstream revision used older versions than the current Cloudflare release guidance. Reuse First does not mean copying a stale lockfile unchanged.

The first CI run installed the upstream lock and found 26 npm advisories: 1 low, 5 moderate, 16 high, 4 critical. The production tree contained 18 advisories: 1 low, 5 moderate, 10 high, 2 critical. The production audit gate correctly failed.

Corrective changes:
- Upgrade to `agents@0.35.0` and `@cloudflare/ai-chat@0.12.4` together.
- Upgrade to AI SDK 7 and `@ai-sdk/provider@4`.
- Remove deprecated `workers-ai-provider`; use `createAI` from `agents/models/ai-sdk`.
- Pin direct Cloudflare packages and preserve the resolved npm lockfile.
- Select `@cf/zai-org/glm-4.7-flash` as a model candidate; no inference request has been made.
- A temporary branch-scoped lock-refresh workflow regenerated the lock from the new manifest and ran `npm audit fix --package-lock-only`. It reported `found 0 vulnerabilities` and produced lock commit `102fb828bbd04e53c7944078cc5e7d814eb352a3`. That temporary workflow was then deleted; it is not part of the final change set.

Official compatibility notes require Agents 0.35.0 or later for AI Chat 0.12.4, and Cloudflare's current model-provider guidance replaces `workers-ai-provider` with `createAI`.

## Implemented

- `cloudflare/jarvis-core/src/app.tsx`: responsive React chat UI with connection status, message composer, stop and clear actions.
- `src/server.ts`: AIChatAgent, Workers AI createAI provider, bounded persisted history (80), durable chat recovery, abort-signal forwarding.
- `wrangler.jsonc`: AI binding, ChatAgent Durable Object SQLite migration and static asset routing.
- `package.json` + `package-lock.json`: pinned dependency graph with Agents 0.35.0 / AI Chat 0.12.4 / AI SDK 7.
- `tests/contract.test.mjs`: four static security/architecture contracts.
- `.github/workflows/jarvis-cloud-core.yml`: npm ci, production audit gate, full audit summary, Wrangler type generation, tests, lint/typecheck and Vite build. No deploy step.

## Security boundaries

- No MCP server registration or client-provided tool schemas.
- No shell, filesystem, arbitrary URL fetching, code execution, task admission or workflow dispatch.
- The system prompt explicitly states that the runtime cannot perform external operations.
- The app has no owner authentication yet. It must not be deployed to a public endpoint until Cloudflare Access or equivalent owner-only edge auth is implemented and tested.
- Workers AI free entitlement, selected model availability, account quota and successful inference remain NOT VERIFIED. No model request was sent.
- No secrets read, paid resource created, production config changed, D1 written, deployment performed or dispatch enabled.

## CI evidence

- Initial implementation run `47708353974` / job `146267991604`: SUCCESS on the pre-upgrade lock. It ran npm ci, 4/4 static tests, oxlint (0 warnings/errors), TypeScript and Vite build. This is not final dependency qualification.
- Security-gate run `47708581358` / job `146268701447`: FAILED as expected because the old lock had 18 production advisories. This prevented unsafe qualification.
- Lock refresh run `47708880180` / job `146269652597`: dependency lock regenerated; npm audit fix reported 0 vulnerabilities; bot push succeeded.
- A first run on the refreshed dependencies found a type error because the code explicitly assigned a boolean to the new ChatRecoveryConfig type. Removed the override; AI Chat 0.12 has durable recovery enabled by default.
- Final Jarvis Cloud Core PR run `47709242964` / job `146270809720`: SUCCESS on code head `71821bbd29e0662e25e5e70f68e97c18c3569f81`. npm ci and full + production audit report 0 vulnerabilities; 4/4 tests pass; oxlint 0 warnings/errors; Wrangler types generated; TypeScript passes; Vite 8.4.1 builds Worker and client bundles.
- Pool Contract Validation run `47709243029` / job `146270809439`: SUCCESS; dispatch=false, 6/6 workflow YAML files parse, README dispatch prohibition and cloud-first/Contour boundary PASS.
- These runs verify the code head. Subsequent documentation-only commits do not change the Jarvis source.

## Status and next step

- Chat code slice: IMPLEMENTED in draft PR #236.
- Build/typecheck/test/security on refreshed lock: **VERIFIED PASS** on code head `71821bbd29e0662e25e5e70f68e97c18c3569f81` (run `47709242964`, job `146270809720`).
- Public preview: BLOCKED pending owner-only authentication and free entitlement/quota verification.
- Cloud Pool task executor/model router/quota isolation: NOT QUALIFIED.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.
- Subsequent PR commits updated documentation only; no Jarvis source files changed after the verified code head above. Re-read the live PR ref before the next pass.
- Next bounded pass: implement owner-only authentication, add negative security tests, then verify Cloudflare free entitlement and quota before a protected preview.

Canonical MediaHub map (separate project; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
