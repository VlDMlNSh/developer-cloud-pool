# Pass 168 — four-agent child timeout bounded by campaign TTL

Date: 2026-12-01  
Status: **VERIFIED (PR merge-result CI)** · **NOT QUALIFIED** · **NOT ACCEPTED**

## Frozen target and change scope

- Default branch: `Основной`
- Frozen base SHA: `34e8c055d20874966382a9de1b0c4ed341a667d2`
- Implementation branch: `fix/pass168-wave-time-budget-ttl-2026-12-01`
- PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/222
- PR head SHA at verification: `7e2426700c5971db3c2c5773c5df087eaaa2b3c5`
- Changed files: three (planner, planner tests, Pool Contract Validation workflow).

The branch was created directly from the frozen default SHA. No code from the stacked PR #218/#188 lineage was merged or rebased into this candidate.

## Finding F-166-01

The earlier four-agent plan candidate clipped `deadlineAt` to campaign expiry, but left `budget.timeoutSeconds` at the configured value. Its test accepted a 1,800-second child timeout even when the campaign had only 600 seconds remaining. A consumer using the timeout without enforcing the absolute deadline could overrun the campaign budget.

## Remediation

The clean-default planner now computes:

```js
campaignTtlSeconds = Math.floor((expiresAt - startedAt) / 1000)
effectiveChildTimeoutSeconds = Math.min(configuredTimeoutSeconds, campaignTtlSeconds)
```

All four children receive the effective timeout and a deadline derived from the same bounded duration. Flooring is intentional: rounding a fractional final second upward could create a deadline after campaign expiry. The planner rejects a remaining TTL below the existing 60-second minimum instead of emitting a budget inconsistent with the lower bound.

The planner remains deterministic and read-only. Plan status stays `PLANNED`; `dispatch=false`, `executionAuthorized=false`, and all child authority declarations remain false. The planner has no network calls or provider SDK access.

**Runtime limitation:** this is a plan-contract correction, not a runtime cancellation mechanism. A consumer must still check/enforce `deadlineAt` at actual execution start and during execution. If dispatch starts late, the absolute deadline—not a fresh full timeout—must govern. No executor integration was added in this pass.

## Reuse First

Reused the repository's existing Node.js approach and platform primitives: `node:crypto`, `Buffer`, native `Date`, and built-in `node:test`. No new package, third-party SDK, paid service, or external runtime was introduced.

## Verification evidence

- GitHub Actions run: [46710684406 — Pool Contract Validation](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46710684406)
- Job: `142868984651`, SUCCESS.
- The job log confirms checkout of PR merge ref `refs/remotes/pull/222/merge`, merge-result SHA `b85dc748e99fe4473a04511a0a47dab950626b0f`, combining PR head `7e2426700c5971db3c2c5773c5df087eaaa2b3c5` with frozen base `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- New planner tests: **14/14 passed**, 0 failed.
- Existing pool security validator: six invariants reported PASS; terminal marker `POOL_CONTRACT_VALIDATION=PASS`.
- Workflow YAML parser: **5/5** workflow files parsed.
- Dispatch gate step passed; no dispatch was performed.
- This is **PR merge-result CI**, not a standalone head-only workflow run. No local test run was performed. Do not upgrade this evidence to exact-head CI.
- Runner emitted a non-failing Node.js 20 deprecation warning for the pinned `actions/checkout` ref; maintenance follow-up remains open.

## Current governance / integration state

- PR #222 remains OPEN / DRAFT / UNMERGED; formal reviews: 0.
- PR #221 (timeline pager) remains OPEN / DRAFT / UNMERGED; latest observed head `2d85fc25bf4ea1e4dcaae6505dcb7e3addc904e3`; its Pool Contract run [46705817589](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46705817589) is SUCCESS. Formal reviews: 0.
- PR #219 (operating protocol and working Context Window) remains OPEN / DRAFT / UNMERGED; head `a41fc84dae6b76f2c0747a4e940f8f5362039f37` before this documentation update; formal reviews: 0.
- PR #218 remains OPEN / DRAFT and stacked on PR #188, not current-default-based. Do not merge the stack wholesale.
- Issue #140 (single current-base D1 admission/lease chain), Issue #94 (Cloud Pool Gemini dispatch requirements), and Issue #96 (owner /next control surface) remain open.
- Ruleset #26550182, `Основной — verified`, is active and targets `refs/heads/Основной`. It requires PRs and resolved review threads, but has **0 required approvals** and no required status-check rule. Classic branch-protection API still reports `protected=false` / protection disabled; combined status for default SHA has no statuses. Do not call branch protections or CI-required governance verified.
- Zizmor's release notes state that v1.31.0 treats `issue_comment` as a fundamentally dangerous trigger; v1.31.1 includes a bug fix for dangerous-trigger audit ignore configuration. The stacked controller candidate's earlier HIGH finding is not remediated or independently dispositioned by this pass.

## AI / OSS delta scan (2026-12-01)

- LangGraph latest observed signed release: 1.2.24 (2026-11-20). WATCH/EVALUATE only; no dependency added. https://github.com/langchain-ai/langgraph/releases
- OpenAI Agents SDK latest observed signed release: 0.26.0 (2026-11-24). WATCH/EVALUATE only; no dependency added. https://github.com/openai/openai-agents-python/releases
- MCP stable specification release remains 2026-07-28, with a stateless protocol core and authorization hardening. No MCP dependency is relevant to this pure local planner. https://github.com/modelcontextprotocol/modelcontextprotocol/releases
- Zizmor release notes: https://docs.zizmor.sh/release-notes/
- Decision: REUSE existing native platform primitives; no new dependencies. Agent frameworks would not solve this timestamp/budget invariant and would expand the dependency and trust surface.

## Explicit non-actions and open risks

No live Gemini dispatch; no agent child runs; no secret values or provider keys read; no credential/account/quota identity verified; no provider call; no hosted D1 operation; no trigger migration; no deployment; no merge; no production write. Gemini roles remain NOT RUN.

The planner's local contract is improved, but the live event provenance, durable admission/lease/fencing/recovery chain, executor deadline enforcement, trusted routing/quota identity, remote UI/state persistence, formal independent review and Contour A acceptance remain NOT VERIFIED or NOT RUN.

**Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.**

## Next bounded step

Have an independent reviewer examine PR #222 and its merge-result evidence. Then port the `deadlineAt` enforcement into the actual executor admission/start boundary on a current-default-based slice, with delayed-start, execution-timeout and expiry-race tests. Keep all dispatch paths disabled.
