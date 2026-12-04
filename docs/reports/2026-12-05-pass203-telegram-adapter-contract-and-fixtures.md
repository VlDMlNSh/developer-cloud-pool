# Pass 203 — Telegram adapter contract and synthetic fixture set

Date: 2026-12-05
Status: VERIFIED (repository/governance recheck and documentation artifacts); executable tests NOT RUN; Telegram NOT CONNECTED.

## Frozen state

- Canonical default branch: Основной; repository metadata confirms default branch name. Latest commit search returns 34e8c055d20874966382a9de1b0c4ed341a667d2.
- PR #231: OPEN / DRAFT / UNMERGED, head 5b3dbe192889479d79f0c96e2dbd89d48639e1f0, base Основной.
- PR #231 exact-head workflow runs: 0; combined statuses: 0; reviews: 0; review threads: 0. Exact-head CI and review remain NOT VERIFIED.
- PR #25 web console prototype remains OPEN / DRAFT / UNMERGED at 8f0c0c57cf24d476a27d456e80ffd1d8ced7ab85.
- PR #30 synthetic OAuth proof remains OPEN / DRAFT / UNMERGED at ad9f9ac598a2414b5209b6923094b16be64630ae.
- Issue #96 owner-only /next admission and Issue #94 four-agent Gemini dispatch remain OPEN. Canonical next-event-controller and Gemini dispatch controller remain NOT FOUND in the canonical workflow set according to the latest verified context.
- Fresh default-branch fetch returned historical Context Window content (last refreshed 2026-11-08), while the documentation branch contains the current Pass 202 context. Do not treat docs branch as canonical implementation.

## Reuse First

Use native Telegram Bot API / Mini Apps / Login as protocol surface. Keep Serverless conditional, Hono existing prototype as gateway candidate, grammY only if needed. Avoid MTProto personal session. No dependencies or runtime code added because canonical source/test layout was not reliably enumerable from current GitHub connector reads.

## Work performed

- Added a normative Telegram adapter contract.
- Added 16 synthetic JSON fixtures: paired owner, non-owner, wrong chat, replay, bot identity mismatch, forged/stale Mini App initData, OIDC state/audience mismatch, unsupported/oversized media, Business consent missing, bot loop/depth, rate limit, ambiguous Cloud Pool acknowledgement and revoked pairing.
- All fixtures encode dispatch=false and executionAuthorized=false, including the positive owner ingress case.
- No live bot, token, personal session, external API call, provider call, dispatch, D1 write, deployment or production mutation.

## Limits

Fixtures are data, not executable tests. Local tests NOT RUN. GitHub connector did not reliably expose source tree paths for the canonical code branch; therefore no speculative runtime module or test runner was added. The next pass should retrieve the exact source tree/blob paths and implement a pure validation module with executable tests, still without live bot credentials.

## Metrics

- Documentation/spec/fixture artifacts: 3 files created.
- Runtime/code/workflow/migration/dependency changes: 0.
- Telegram bots/connections/tokens/messages: 0.
- Provider calls / dispatch / hosted D1 writes / deployment / merge: 0.
- Local tests: NOT RUN.
- Exact-head CI/review: NOT VERIFIED (0 runs, 0 statuses, 0 reviews, 0 threads on PR #231 head at recheck).
- Actual elapsed time: not measured.

Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.