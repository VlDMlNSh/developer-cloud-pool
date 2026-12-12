# Pass 309 — Gemini Agent 4 controller contract hardening

Date: 2026-12-12 (Europe/Vilnius)

## Target and scope
- Cloud Pool canonical branch `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- MediaHub canonical branch `main`: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`.
- Existing MediaHub PR #760 adds Agent 4 to the signed controller; it remains a separate working branch.
- Bounded work: review and harden Agent 4 child PR scope enforcement, reduce its permissions, and verify exact-head CI. No Cloud Pool runtime changes.

## Reuse First
- Decision: ADAPT the existing signed Agent 3 child workflow and established controller dispatch transport.
- No new third-party dependencies, queue, broker, scheduler or runner type.
- Agent 4 role is architecture/OSS-reuse research only; its child workflow is not permitted to edit application/runtime code.

## Security finding and remediation
1. The initial Agent 4 workflow exposed `issues: read`, although its configured MCP tool allowlist and provenance checks did not need the scope. Removed it. Remaining child job scopes: `contents: write`, `pull-requests: write`, `actions: read`.
2. The original validator verified new branch/PR identity but did not enforce Agent 4's documentation-only scope. Added a strict check: exactly one added file at `docs/checkpoints/agent-4-architecture-oss-research-<dispatch UUID>.md`, 1–200 added lines, zero deletions, and no other changed files. Runtime, workflow, source, migration, multiple-file and update attempts fail closed.
3. First implementation relied on `changed_files` in GitHub's PR-list response. A live GET showed the list endpoint omits that field. The validator now reads the single PR detail endpoint `GET /pulls/{number}`, verifies the returned PR number, and reads `GET /pulls/{number}/files?per_page=100`. The detail response's `changed_files` count is checked against the one-file manifest.
4. Regression tests model the actual API behavior: list response omits `changed_files`, detail response provides it, and the changed-file endpoint returns the exact manifest.

## Exact-head verification
- MediaHub source/test head: `338fb78f19bb82e0f934e8ee27c02cf4b32d8290`.
- PR #760 current head: `09679581a190e6da851d7bf8b3d3f1ccb683e689`; it is one documentation-only commit ahead of the fully tested code head (only `docs/reports/2026-12-01-fourth-gemini-agent-integration.md` changed).
- Gemini workflow contract validation run `48942213204`, job `150529627411`: SUCCESS.
  - actionlint v1.7.7: SUCCESS.
  - Seven test suites: 3 + 4 + 7 + 12 + 13 + 3 + 17 = 59 tests, all SUCCESS.
  - Agent 4 dispatch provenance suite: 17 tests, including positive path, wrong-path, multiple-file, oversized-file, deletion and live PR-detail API fixtures.
- Controller probe run `48942213315`: SUCCESS. PR context was treated as untrusted; readiness and child dispatch jobs SKIPPED.
- Non-launching PR caller-context probe run `48942213191`: SUCCESS.
- Other exact code-head checks: Provider Contract `48942213156`, Astra Cloud Runtime `48942213179`, AI Factory `48942213209`, Astra Verify `48942213218` — SUCCESS.
- Intermediate SHA `3ec288cf54e714b16ef613795dcefdf97392e837` had a failing fake-API fixture because it did not model the new PR-detail lookup. The fixture was corrected in the next commit; exact code-head `338fb78` passed all five ruleset-required checks. No unresolved test failure remains at the tested code head.

## Current PR and qualification status
- MediaHub PR #760: OPEN / DRAFT / UNMERGED; formal reviews: 0; base `main` @ `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`.
- Agent 4 child workflow has not been dispatched. No Gemini invocation or external provider request occurred.
- No secret values were read. Presence of `GEMINI_API_KEY_4`, distinct upstream account identity, independent quota domain, and controller batch-flag/secret readiness remain NOT VERIFIED.
- Trusted-main no-secret controller probe remains NOT RUN; the successful probe was on the PR context and verified it as untrusted.
- The canonical MediaHub main controller remains three-role until PR #760 is merged. Agent 4 is implemented only in the open PR branch.
- Current CLI profile pins Gemini CLI `0.64.0`. Official stable `0.73.0` was released on 2026-12-08 with MCP OAuth origin-consistency and shell-wrapper policy hardening. Do not silently bump; run a no-secret compatibility/install smoke and review action compatibility first. Source: https://geminicli.com/docs/changelogs/latest/
- Agent 4 code/contract verification: VERIFIED. Agent 4 live provider/account qualification: NOT VERIFIED. Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Cloud Pool boundary and next step
- No files, migrations, secrets, dispatch flags or runtime infrastructure changed in `developer-cloud-pool`.
- No Gemini controller dispatch, Claude runtime, DSH, Resource Probe, deployment, merge or production mutation occurred.
- Next: complete PR #760's independent security review and canonical merge gates; only then perform an authorized trusted-main no-secret probe, read metadata-only credential/variable availability, and later a separately authorized free-tier canary. Do not dispatch a provider task until all gates pass.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## Pass 309 final update — four-role free-model routing guard

- The four MediaHub child workflows previously allowed `vars.GEMINI_MODEL` to replace the default model. This was an unbounded routing override and could defeat the free-only policy.
- Agent 1, Agent 2, Agent 3 and Agent 4 are now pinned to `gemini-3.5-flash-lite`; the arbitrary repository-variable override has been removed from all four child workflows.
- Added a contract test requiring that exact model in all four roles and rejecting variable/expression overrides.
- Official Google pricing lists standard `gemini-3.5-flash-lite` under Free Tier with no per-token charge. This does not prove that the configured Gemini project is on the free tier or has quota remaining; project billing/tier and per-account quota remain NOT VERIFIED. No model was invoked.
- Final tested MediaHub code SHA: `22efcde6c1aea8ef641aefed8547346fa5702831`.
- Exact-head Gemini contract validation run `48942530003`, job `150530653918`: SUCCESS; actionlint v1.7.7; 60 tests across seven suites (3 + 4 + 8 + 12 + 13 + 3 + 17).
- Exact-head controller probe `48942530022`: SUCCESS, readiness/dispatch jobs SKIPPED. PR-context no-secret probe `48942529999`: SUCCESS.
- Exact-head required status checks: Provider Contract `48942530013`, Astra Cloud Runtime `48942529978`, AI Factory `48942530069`, Astra Verify `48942530016` — SUCCESS.
- Latest PR #760 head `428467356d4537fd6b8ec16d6cf833720049a59b` adds only a documentation update to the tested code head `22efcde...` (report-only successor). PR remains OPEN/DRAFT/UNMERGED with 0 reviews.
- Four-agent code/config contract: VERIFIED. Actual provider/project free-tier entitlement, individual account identities/quota separation, controller batch-flag readiness, trusted-main no-secret probe and actual Gemini execution: NOT VERIFIED / NOT RUN.
- Contour A remains BLOCKED / NOT ACCEPTED; Contour B remains BLOCKED.
