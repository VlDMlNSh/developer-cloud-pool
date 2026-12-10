# Pass 248 — authenticated Agent WebSocket route qualification (2026-12-08)

## Execution contract

- Contour: A only.
- Canonical default branch target: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd` (rechecked earlier in the current workstream; no canonical writes).
- Code target before pass: PR #243 @ `90d80678088f59f302948d7dadff7876374a18c8`.
- Working branch: `feat/pass238-turnstile-oauth-gate-2026-12-08`.
- Scope: exercise the authenticated same-origin positive Agent WebSocket route in the existing Workers runtime test harness.
- Prohibited: secrets, live provider calls, dispatch, Cloudflare resource mutations, deployment, merge, production action, Contour B.

## Reuse First

- REUSE Cloudflare Agents SDK `routeAgentRequest`, existing `ChatAgent` Durable Object binding, and existing Vitest + `@cloudflare/vitest-plugin` workerd runtime.
- Official Cloudflare routing contract maps binding `ChatAgent` to `/agents/chat-agent/{name}`; authenticated checks must occur before forwarding the upgrade. See https://developers.cloudflare.com/agents/runtime/routing/authentication/ and https://developers.cloudflare.com/agents/getting-started/testing-your-agent/.
- No new dependency or external service.

## Implementation

PR #243 received two commits in this pass:
1. `8998ec1721e3d2487e47c923b6ab088035e94bc4` added a positive authenticated same-origin WebSocket test and registered the existing ChatAgent Durable Object in the local runtime test harness.
2. `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23` corrected the route to the SDK's canonical kebab-case binding path `/agents/chat-agent/{name}`.

Current PR #243 HEAD: `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`.

Files changed in the pass:
- `cloudflare/jarvis-core/runtime-tests/worker-http.test.ts`
- `cloudflare/jarvis-core/vitest.runtime.config.ts`

No application source or security policy changed.

## CI evidence

- First exact-head run [48102509188](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48102509188) FAILED in Workers runtime tests. The new test initially used `/agents/chat/{name}`, which resolved to a nonexistent binding. Logs explicitly reported namespace `chat` did not match a Durable Object binding; the observed response was HTTP 400 instead of 101. This was a test route/binding-name mismatch, not evidence of an authentication bypass.
- Corrected route to `/agents/chat-agent/{name}` using the Cloudflare documented binding-name mapping.
- Second exact-head run [48102720733](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48102720733) completed `success` on exact HEAD `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`. Logs confirm Workers runtime: 2 files passed / 23 tests passed; Node contract suite: 41 passed / 0 failed; npm dependency audits: 0 vulnerabilities; oxlint: 0 warnings / 0 errors; TypeScript check passed; Worker and client production builds passed (no deploy).
- Existing prior PASS 247 CI run [48101285899](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48101285899) was green on the previous code SHA, but does not validate this pass's test additions.
- Local test execution: NOT RUN. GitHub Actions is the only executed test environment in this pass.

## Validation and governance

- Exact source read-back at `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`: VERIFIED for changed test and runtime config files. Exact-head CI run 48102720733: VERIFIED SUCCESS.
- PR #243 remains OPEN/DRAFT/UNMERGED at exact HEAD `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`.
- Formal reviews: 0; review threads: 0; independent security review NOT RUN.
- Issue #239 remains OPEN. Positive WebSocket handshake is not yet verified until exact-head CI passes. Browser CSP is already constructed with a host-scoped `wss://` connect source and existing unit tests cover WebSocket passthrough; this pass adds the missing positive route integration case.
- PR #244 remains OPEN/DRAFT; latest docs PR head before Pass 248 docs changes: `00a166e7922c663327e3573329938bc8fdd257d0`. Its exact-head pull_request CI remains NOT VERIFIED (no run observed on the previous head).
- Canonical `Основной` remains unchanged. No merge or deployment.

## Security and side effects

- Secrets read: 0.
- Provider/model calls: 0.
- Gemini/Claude dispatches: 0.
- Cloudflare resource or billing writes: 0.
- Deployments: 0.
- Merges: 0.
- Production changes: 0.
- Contour B work: 0.

## Disposition

- Code pass: SUCCEEDED (commits pushed to existing PR branch).
- Exact-head CI: VERIFIED SUCCESS on run 48102720733.
- Independent security review: NOT RUN.
- Issue #239: OPEN.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: BLOCKED.

## Next mission

1. Poll exact-head run 48102720733 until terminal; inspect test logs.
2. If positive WebSocket test passes, retain exact-head evidence and proceed to browser CSP/build-artifact verification.
3. If it fails, correct only the test harness/route issue and rerun on a new exact SHA.
4. Obtain independent security review on immutable final code SHA.
5. Keep Issue #239 open until the full acceptance criteria, hosted ingress, protected preview, and independent review are evidenced.
