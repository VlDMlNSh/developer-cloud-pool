# Pass 293 checkpoint — OAuth atomic admission

Date: 2026-12-11

## Current state
- Candidate fix **VERIFIED** at `0ea4607721791c24117c82d217abaedc7cb23a83`, PR #248 OPEN / DRAFT / UNMERGED.
- Parent PR #243 remains OPEN / DRAFT / UNMERGED at `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`.
- Issue #239 OPEN.
- Canonical `Основной` HEAD: `c0ab6a2e610901e3f070c59e895897416416c9a1`; no code changes made to it.
- Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.

## Verified implementation
`AuthStore.admitOAuthStartAttempt()` now combines replay and rate-limit decisions in one SQLite `transactionSync()`, inserting token fingerprint and OAuth start event together only when admitted. The HTTP route invokes this combined operation after Siteverify. Rejected per-client/global requests do not occupy replay ledger capacity.

## Evidence
- RED: run 48728378761 on test-only commit `e7f50f8709f162d562dda0e5864ad84ebe18db85` reproduced owner recovery failure (429 vs expected 302).
- GREEN: run 48728887455 / job 149793078381 on final SHA `0ea4607721791c24117c82d217abaedc7cb23a83` — SUCCESS.
- Worker runtime: 28/28 tests.
- Contract tests: 41/41.
- Production + full dependency audits: 0 vulnerabilities.
- Wrangler types, lint/typecheck and no-deploy build: SUCCESS.
- Compare: 4 commits ahead / 0 behind; exactly 4 files changed (server + two runtime test files + static contract test).

## Governance
- PR #248 formal reviews 0; review threads 0.
- Independent security review NOT RUN.
- Gemini Agents 1–4 NOT RUN; Claude Code server 3 NOT VERIFIED.
- No secret reads, live provider calls, deploys or merges.
- Active ruleset 26550182 applies to canonical `Основной`; requires PR and review-thread resolution; approving review count configured as 0.

## Residual risk
The legacy separate AuthStore helpers remain for compatibility/legacy tests; no OAuth-start HTTP route uses them. Old replay rows may remain until their current short TTL expires. Tests use synthetic provider responses only.

## Next step
Independent final-SHA review via approved path, resolve feedback, rerun exact-head CI. Keep PR #248 and PR #243 draft; no merge/deploy. Do not start Contour B.
