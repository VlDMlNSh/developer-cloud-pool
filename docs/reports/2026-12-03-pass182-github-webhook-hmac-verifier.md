# PASS 182 — GitHub webhook HMAC verifier foundation

Date: 2026-12-03  
Status: IMPLEMENTATION PUBLISHED; CI PENDING; transport/command ingress NOT QUALIFIED.  
Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Frozen target and scope
- Canonical Cloud Pool default: `Основной @ 34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Clean branch: `feat/pass182-github-webhook-hmac-verifier-2026-12-03`, created directly from that SHA.
- PR #226 is OPEN/DRAFT/UNMERGED; head `5f45375ad6640b1c39134018cfaef46311afee28`.
- Bounded scope: pure signature/header verifier, no-network tests, Pool Contract Validation integration.
- Prohibited: receiver deployment/configuration, webhook registration, secrets/variables access, D1 writes, relay, trigger mutation, dispatch, provider calls, deployment, merge and production changes.

## Evidence and implementation
Files:
- `scripts/github-webhook-signature.mjs`
- `scripts/github-webhook-signature.test.mjs`
- `.github/workflows/pool-contract-validation.yml`

Implementation:
- Accepts raw `ArrayBuffer`/typed-array bytes only and snapshots them once before any async operation; does not accept parsed/re-serialized JSON.
- Enforces a conservative 256 KiB application body limit (not a GitHub platform limit).
- Requires exact `issue_comment` event, GUID-shaped delivery ID and `sha256=<64 hex>` signature.
- Imports an HMAC-SHA256 key through Web Crypto and verifies the header with `subtle.verify`.
- Hashes the exact same immutable byte snapshot for evidence.
- Does not parse payload, accept owner command semantics, persist replay state or authorize execution. Results keep `dispatch=false` and `executionAuthorized=false`.

Tests include GitHub's published `Hello, World!` HMAC-SHA256 vector; body alteration and reserialization; malformed/missing signature; missing secret; malformed delivery ID; event mismatch; oversized payload; and mutation of the caller buffer after invocation.

## Reuse First / Technology Watch
- REUSE standard Web Crypto HMAC verification and Node built-in `node:test`; no new dependency.
- GitHub's current documentation instructs receivers to verify `X-Hub-Signature-256` against the original request body, avoid ordinary string equality, and use `X-GitHub-Delivery` to identify redeliveries. A redelivery uses the original delivery GUID.
- Zizmor's audit documentation continues to classify `issue_comment` as a dangerous trigger; this pure verifier is not a substitute for independent review or an ingress redesign.
- No queue, workflow engine, HTTP framework or OSS runtime adopted. No receiver yet.

Sources:
- GitHub signature validation: https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries
- GitHub webhook best practices: https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks
- Zizmor dangerous-triggers audit: https://docs.zizmor.sh/audits/#dangerous-triggers

## Verification
- Commit sequence: verifier `fc0e989c12c541ca7bb8e73beb234b34cda5ebfe`; initial test `2bf0d107a01107abff2e6590734573185e5dc832`; workflow `8fab1a80e87d43502500a905752bb8f88dd7f1d8`; immutable-buffer test correction / final PR head `5f45375ad6640b1c39134018cfaef46311afee28`.
- GitHub read-back blob SHAs: verifier `bf5fc06526ba6cd032de86b321035fe0762d9deb`; test `aaa12343ad0cc5dd21ab6b3f39633712f1bc4611`; workflow `31342c0c3047e92aef0f4a2e5d0a35c87a66c987`.
- Pool Contract Validation run `47168159218`: SUCCESS; job `144473874092` SUCCESS. Run checked out exact source/test head `5f45375ad6640b1c39134018cfaef46311afee28`; dispatch assertion, workflow YAML parse and pool-security validation step completed successfully. That step invokes both `validate-pool-contract.mjs` and `node --test scripts/github-webhook-signature.test.mjs`.
- Final PR head `66a02558380dcd75fe84432bfa671196697382a9` adds only documentation after the tested code head; no new workflow run was returned for that docs-only head.
- Local test invocation NOT RUN. No D1/Worker integration tests, no real HTTP delivery and no hosted secret/provider operation.
- Formal PR reviews: 0. PR remains Draft/unmerged. CI passing alone will not qualify ingress.

## Risks and limitations
- The module has no HTTP receiver and therefore has not proven access to authentic network headers/raw request bytes.
- Webhook secret storage/rotation and receiver identity are unconfigured/not verified.
- Delivery GUID is returned but not durably deduplicated; a future receipt must enforce unique delivery ID and link it to the authenticated event.
- The source comment ID on Issue #96 must remain the business command idempotency key; transport delivery ID must not replace it.
- Signature verification alone does not prove the exact Issue #96 owner/repository/comment/body semantics, nor replay safety, trusted timestamping or authorization.
- Zizmor HIGH remains unresolved; do not enable `issue_comment` controller or dispatch.

## Metrics
- Qualified executors added: 0.
- Successful live tasks evidenced: 0.
- Dependencies added: 0.
- Local tests: NOT RUN; CI: QUEUED / NOT VERIFIED at report time.
- Actual engineering time, throughput, queue latency, recovery time and cost per successful task: NOT MEASURED.

## Next mission
After exact-head CI/log verification, design the smallest trusted HTTP receiver boundary and durable idempotent relay:
1. preserve raw bytes and the three required headers before JSON parsing;
2. verify HMAC and bound body size;
3. validate repository/owner/Issue #96/comment payload semantics;
4. persist a unique delivery receipt and bind it to source comment ID on the canonical D1 ledger;
5. return 2xx only after durable receipt persistence, with duplicate redelivery recognized by the same delivery GUID;
6. ensure relay is transport-only and cannot become an independent authorization source.
Do not provision secrets, configure a live webhook, deploy, switch the Actions trigger or dispatch until independent security/governance review and owner-authorized setup are complete.

Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
