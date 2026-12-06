# Jarvis Cloud Core — first vertical slice

This adapts the official MIT-licensed Cloudflare Agents Starter and uses the current Agents SDK chat runtime and createAI provider. Upstream source reviewed at commit 389de4b3d7988f1b9da00c9a5ee0fa41ba8fc749; the upstream MIT notice is retained in LICENSE.

## Included

- React chat UI responsive down to mobile widths.
- Cloudflare Agents SDK AIChatAgent on a Durable Object with SQLite-backed message persistence.
- AI Chat 0.12 durable recovery defaults enabled and history is bounded to 80 persisted messages.
- Workers AI model route candidate: @cf/zai-org/glm-4.7-flash, via the current Agents SDK createAI provider.
- No MCP registration, shell, filesystem, arbitrary network tools, task admission, GitHub workflow dispatch or external side effects.
- Chat-only system contract: the model must not claim to have executed work.

## Status and deployment boundary

**Implementation candidate only — not deployed, not authenticated, and not qualified.** The current app has no owner authentication. Do not deploy it to a public URL until Cloudflare Access or an equivalent verified owner-only edge authentication policy is applied and tested. No production deployment is authorized by this change.

Dependency versions are aligned with Agents 0.35.0, AI Chat 0.12.4 and AI SDK 7. The previous starter lock audit found 26 advisories; the refreshed 313-package lock now reports zero vulnerabilities. Workers AI account entitlement, model availability, free quota and successful live inference are NOT VERIFIED. Wrangler uses the upstream remote AI binding pattern; running a chat request can consume account quota. Do not send model requests until free entitlement and quota are confirmed. There is no paid fallback.

## Local validation

Requires Node.js 22.12+ (Vite 8) and npm.

    npm ci
    npm run types
    npm test
    npm run check
    npm run build
    npm run dev

Local development does not prove Cloudflare deployment or a live model route. The generated env.d.ts is ignored; npm run types creates it.

## Next gates

1. Verify account Workers AI free entitlement and selected model availability without reading any secrets.
2. Add and test owner-only authentication before any remote preview deployment.
3. Build and deploy only to a protected preview after CI and explicit preview authorization.
4. Test phone/desktop, reconnect and persisted conversation behavior with evidence.
5. Keep privileged task execution outside this chat runtime.
