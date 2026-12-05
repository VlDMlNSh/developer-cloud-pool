# Pass 204 — Telegram Adapter Validator

Date: 2026-12-05

Status: IMPLEMENTATION CREATED; TESTS NOT RUN; CI NOT VERIFIED; NOT MERGED.

## Frozen scope

- Base branch: `Основной`
- Target SHA: `34e8c055d20874966382a9de1b0c4ed341a667d2`
- Working branch: `feat/pass204-telegram-adapter-validator`
- Scope: pure, deterministic Telegram ingress decision module; synthetic fixture-driven tests; CI wiring.
- Prohibited: live Telegram, secrets, provider calls, dispatch, D1 writes, deployment, merge, paid resources.

## Fresh source audit

The canonical recursive Git tree was read at the target SHA. Relevant executable files present were `scripts/pool-supervisor.mjs` and `scripts/validate-pool-contract.mjs`. No Hono gateway, package manifest, Telegram adapter, D1 ledger or task receipt module was present in the canonical tree. The existing supervisor workflow is explicitly retired heartbeat-only. Therefore the implementation is intentionally isolated and is not wired into a production ingress route.

## Work completed

- Added `scripts/telegram-adapter-validator.mjs`.
- Added all 16 Pass 203 synthetic vectors at `tests/fixtures/telegram-updates.v1.json`.
- Added `tests/telegram-adapter-validator.test.mjs` using Node's built-in test runner.
- Updated `.github/workflows/pool-contract-validation.yml` to include test/fixture paths and execute the test file.
- Added strict envelope/input/state allowlists, replay and ordering checks, payload bounds, rate-limit checks, owner/pairing checks, OIDC claim-result checks, Business consent, bot-loop bounds and ambiguous-ack reconciliation.
- Positive owner ingress yields only a typed `pending_request`; it never dispatches or authorizes execution.

## Security boundary and limitations

The validator has no network, persistence, credential, dispatch, runner or Cloud Pool API capability. Its booleans such as `paired_owner`, `bot_identity_valid`, `signature_valid` and OIDC claim checks must be populated only by trusted upstream verification, never copied from raw Telegram input. This pass does NOT implement cryptographic Telegram initData/OIDC verification, owner session authentication, durable replay/idempotency storage, rate-limit persistence, D1 admission, or live Telegram integration.

Every result explicitly returns `dispatch=false`, `executionAuthorized=false`, `credentialsIssued=false`. Unknown top-level and input fields fail closed.

## Verification

- Repository tree and source files: read.
- New files and workflow: GitHub read-back performed.
- Fixture count: 16 (from Pass 203 JSON).
- Local test execution: NOT RUN.
- Exact-head CI: NOT VERIFIED; initial head `c563b725985c151adc06c01cfb62567035cfd820` returned 0 workflow runs at first immediate query. Recheck final PR head.
- Formal review: pending.
- Branch protection direct read: HTTP 403; effective protection details NOT VERIFIED.
- Active ruleset collection: ID `26550182`, enforcement active; detailed rules not verified.

## Governance / execution

PR #232: OPEN / DRAFT / UNMERGED, base `Основной` at target SHA. No merge, deployment, secret reads, Telegram connection, provider calls, D1 writes, agent dispatch or production mutation.

PR #231 remains OPEN / DRAFT / UNMERGED with no exact-head CI runs or reviews observed. Issues #96 and #94 remain open; dispatch remains fail-closed.

## Metrics

- Files added/changed in implementation branch: 4 initial files plus two follow-up code/test hardening commits (report/checkpoint/context docs added separately).
- Executable tests verified: 0 (NOT RUN).
- Agent runs: 0 (NOT RUN).
- Live Telegram connections: 0.
- Actual elapsed time: NOT MEASURED.
- Performance baseline/change: NOT MEASURED.
- Defects: no runtime defect confirmed; cryptographic and durable-state integrations remain out of scope.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## Next

Recheck exact-head PR #232 Actions and statuses, fix failures, obtain independent review and verify effective ruleset details before any merge. Then implement cryptographic Telegram verification and durable idempotent admission as separate, reviewed trust boundaries.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## Pass 204 verification addendum — final candidate head

- Implementation/test head validated by CI: `7a0ab05fbb4525fd1c997bc6ca87d110350aed09`; subsequent commits only updated report/checkpoint/Context Window. Current PR head must be refreshed from GitHub; base SHA `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Exact-head Pool Contract Validation run `47451092653`: COMPLETED / SUCCESS. Job `145452768195`; workflow YAML parse succeeded; existing pool contract validator passed; Node test runner passed 5/5 subtests, including all 16 Pass 203 fixtures and additional ordering, forged-field, strict-schema and rate-limit checks.
- Earlier candidate runs exposed test failures (unsupported media ordering, rate-limit decision ordering, and outdated privileged-field expected reason). They were corrected; final exact-head run is green. Historical failed runs remain visible and are not hidden.
- Final PR #232 remains OPEN / DRAFT / UNMERGED; formal reviews 0; inline review comments 0. No merge was attempted.
- Ruleset #26550182 detail read: active for exactly `refs/heads/Основной`; deletion and non-fast-forward prohibited; PR required; approving review count 0; review-thread resolution required; no bypass actors; current user bypass never. Direct branch-protection endpoint still HTTP 403, but ruleset body was readable.
- No runtime integration, Telegram cryptographic signature/JWKS verification, durable D1 admission/replay storage, owner-session auth, provider calls, secrets read, dispatch or deployment was performed. Those remain separate required work.


## Final expanded adversarial coverage

- Added explicit OIDC nonce-mismatch coverage and Cloud Pool API-unavailable reconciliation coverage.
- Latest implementation/test commit: `4c13b487dda3011eb043f5c8254a1d16c744db0e`.
- Exact-head Pool Contract Validation run `47451405584`: COMPLETED / SUCCESS. Existing pool security contract validator passed; all workflow YAML parsed; Node test runner passed 6/6 subtests, including the full 16-vector Pass 203 fixture set, stable idempotency, out-of-order handling, forged privileged fields, strict unknown-field rejection, malformed rate-limit rejection, OIDC nonce mismatch and unavailable-API reconciliation.
- Earlier failed CI attempts remain in history and were corrected before the passing run.
