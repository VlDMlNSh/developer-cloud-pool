# Agent Orchestration Contract v1

**Date:** 2026-12-31  
**Status:** PROPOSED — specification only; runtime NOT IMPLEMENTED, dispatch NOT RUN, agents NOT QUALIFIED.  
**Scope:** Cloud Development Pool / Contour A only.  
**Code baseline:** canonical `Основной` @ `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`; candidate PR #290 @ `6efcc3b45a74d8afeb7720f3526b246e26f10999`.  
**Documentation baseline:** branch `docs/pass372-current-runtime-and-persistent-host-audit-2026-12-27` @ `2d8cc278f3920afa7645287fc66122aa61335cc2`.

This contract defines five specialized tool profiles operating as one evidence-driven engineering pipeline. It does not assert that any tool is installed, connected, credentialed, available on a free route, or qualified as a Cloud Pool executor.

## 1. Normative principles

1. **One dispatcher.** One control-plane authority admits a run, validates its immutable contract, schedules work, owns durable state, reconciles results and evaluates gates. Agents never dispatch siblings or grant permissions.
2. **One implementation owner per task.** Exactly one `implementation_owner` has write authority for a task's source scope.
3. **Distinct deliverables.** Research, implementation, patching, runtime QA and security audit have separate outputs. No agent repeats another stage as a substitute for its accountable result.
4. **No shared writable worktree.** Every write-capable task receives its own branch and isolated checkout/worktree. Read-only roles receive separate read-only checkouts.
5. **Aider is conditional.** It is not automatically dispatched after Claude Code. Aider requires a separately approved patch-task, immutable base SHA, path scope, branch, worktree and exclusive write lease.
6. **Evidence is SHA-bound.** Every report and verdict identifies the exact input and candidate commit SHA. A new candidate commit invalidates dependent test, QA and audit evidence from the previous SHA.
7. **No self-acceptance.** Agent output is untrusted. No agent may set `ACCEPTED`, merge a PR, deploy, edit secrets, change permissions or override a gate.
8. **Fail closed.** Missing authority, identity, quota, runtime, lease, provenance or evidence means `NOT VERIFIED` or `BLOCKED`.
9. **Contour A only.** Contour B and MediaHub product work remain blocked until formal Contour A acceptance.

Allowed statuses remain: `PLANNED`, `DISPATCHED`, `RUNNING`, `SUCCEEDED`, `VERIFIED`, `QUALIFIED`, `ACCEPTED`, `NOT RUN`, `BLOCKED`, `FAILED`, `NOT VERIFIED`. Pipeline stage names are separate from statuses.

## 2. Target topology

```text
GitHub owner control event / task issue
                |
                v
       ORCHESTRATOR / DISPATCHER
       admission · immutable contract · queue
       lease/fencing · quota · state · evidence
                |
       +--------+---------+----------+-----------+
       |                  |          |           |
       v                  v          v           v
   Gemini CLI         Claude Code  OpenHands    Goose
   RESEARCH           IMPLEMENT    TESTING      AUDIT
                          |
                          | explicit patch-task only
                          v
                        Aider
                        PATCH
                |
                v
       CI / security / provenance / governance
                |
                v
       QUALIFICATION -> owner acceptance
```

These are five registered capabilities, **not an instruction to dispatch five child jobs for every task**. Aider is conditional; other profiles run only when required by the task contract and individually qualified. Per-run fan-out must be explicitly specified and approved; it is never inferred from the number of registered tools.

Goose is the independent audit profile, not the global dispatcher. It may organize its own audit checklist but does not own admission, queue, task assignment, credentials, run state or acceptance.

## 3. Role and permission matrix

| Profile | Stage | Accountable output | Source access | Write authority |
|---|---|---|---|---|
| Gemini CLI | RESEARCH | `research.md`: architecture, OSS candidates, evidence links, assumptions, gaps and risks | Read-only checkout and approved public sources | No |
| Claude Code | IMPLEMENTATION | Implementation commits, focused tests and notes on a task branch | One isolated checkout for the assigned task | Yes; sole owner of that task's source scope |
| Aider | PATCHES | Bounded patch commit/PR, change summary and focused test result | Separate checkout/worktree and patch-task branch | Conditional; explicit patch-task only |
| OpenHands | TESTING | QA report with scenarios, commands, outputs, screenshots/traces, environment and candidate SHA | Read-only source checkout plus disposable runtime/scratch space | No tracked source writes |
| Goose | AUDIT | `security-report.json`: authority, trust boundaries, permissions, dependencies, provenance and evidence findings | Read-only checkout, contract and evidence manifest | No |

### Gemini CLI — RESEARCH
- Inspect the pinned target SHA, interfaces, dependencies and mature reusable OSS.
- Separate facts, assumptions and recommendations; cite primary sources.
- No repository edits, commits, secret access, issue mutation or dispatch.
- Gemini subagents are optional internal research delegates of one parent task. They do not prove separate Pool workers, provider identities or independent quota pools.

### Claude Code — IMPLEMENTATION
- Default implementation owner when assigned by the contract.
- Works only on its isolated task branch and allowed paths.
- Use hooks and permission controls as defense in depth; runner/OS isolation, GitHub token scope and CI remain authoritative.
- No merge, deploy, secrets administration, permission changes or sibling dispatch.
- Hands off a candidate SHA and change manifest; cannot self-certify `VERIFIED` or `ACCEPTED`.

### Aider — PATCHES
- Not mandatory and never auto-dispatched for every Claude change.
- Receives a distinct patch-task for a specific defect, with immutable base SHA, path allowlist, expected behavior and focused tests.
- Uses its own branch/worktree; never edits Claude's working copy.
- Returns a patch commit/PR. The dispatcher does not copy files into another agent's checkout.
- Integration creates a new candidate SHA and invalidates prior evidence for the old SHA.
- Aider lint/test feedback is useful local feedback, not independent CI or final acceptance.

### OpenHands — TESTING
- Runs the candidate application or changed behavior in an isolated ephemeral runtime.
- Exercises user paths through browser, CLI or API as required by acceptance criteria.
- Provides reproducible commands, environment, outcomes and exact candidate SHA.
- May write temporary build/runtime data inside disposable scratch space, but not tracked source files or commits.
- Does not replace unit/integration CI. A finding becomes a separate defect/patch-task; OpenHands does not repair source inline.

### Goose — AUDIT
- Audits the candidate diff, task contract, permission graph, workflow triggers, credential boundaries, dependency/provenance evidence and reports.
- Starts from the candidate SHA and evidence manifest, not the implementation agent's conversation or self-reported conclusion.
- Read-only: no file writes, commits, merge, deploy, secret access or permission changes.
- Findings include severity, affected path, evidence, reproducibility and remediation.
- Subagents are optional. Goose documentation says autonomous subagent creation is unavailable in Manual and Smart approval modes. Do not weaken auditor permissions or switch to unrestricted autonomous mode just to enable subagents; one read-only audit instance is the default.

## 4. Immutable Task Contract

Every task MUST have one immutable, schema-validated Task Contract before any worker starts. Persist its digest in the Development Run.

Required fields:
- `schema_version`, unique non-reusable `run_id` and `task_id`;
- exact `repository`, immutable `target_sha`, bounded `scope` and explicit non-goals;
- exactly one `implementation_owner`;
- required/optional `role_assignments`, each with one unique deliverable;
- `allowed_paths`, `denied_paths`, `allowed_operations` and `forbidden_operations`;
- observable `acceptance_criteria` and `verification_plan`;
- per-role time, concurrency, output and provider usage `budgets`;
- lease scope, expiry and monotonic fencing-token expectation;
- artifact paths, formats, retention and digest rules;
- idempotency key and retry/reconciliation policy.

The contract contains credential policy references only. Never embed credential values, tokens, private keys, environment dumps or provider session material. Credentials, when separately approved, are injected only into the isolated executor job that requires them. The dispatcher and evidence collector do not receive provider secret values.

Illustrative template only — not a live task or authorization:

```yaml
schema_version: 1
run_id: CDP-YYYY-NNN
task_id: CLOUD-NNN
repository: VlDMlNSh/developer-cloud-pool
target_sha: "<40-character immutable Git SHA>"
scope: "<single bounded result>"
implementation_owner: claude-code
roles:
  researcher: {tool: gemini-cli, mode: read-only, required: true}
  implementer: {tool: claude-code, mode: isolated-write, required: true}
  patch_assistant:
    tool: aider
    mode: isolated-write
    activation: explicit-patch-task-only
    required: false
  tester: {tool: openhands, mode: read-only-source-disposable-runtime, required: true}
  auditor: {tool: goose, mode: read-only, required: true}
write_policy:
  one_writer_per_task: true
  shared_writable_worktree: false
  merge_allowed: false
  deploy_allowed: false
  secret_admin_allowed: false
acceptance:
  candidate_sha_required: true
  exact_head_ci_required: true
  independent_qa_required: true
  independent_security_audit_required: true
  missing_evidence: NOT_VERIFIED
```

Real path allowlists, budgets, timeouts, runtime IDs, artifact paths, lease keys and acceptance checks must be populated from the specific issue and verified repository state before dispatch.

## 5. Worktree and write-lease protocol

1. Each dispatched role receives a fresh GitHub-hosted ephemeral runner job or an equivalently isolated, qualified runtime. No persistent local machine is assumed for Contour A.
2. Each role checks out the exact SHA named in its envelope. Separate jobs do not share writable filesystems, Git indexes, credential directories, agent homes or browser profiles.
3. The implementation owner has the only write lease for the task's approved path set. A second writer is rejected even when it uses a different tool.
4. Aider gets a unique branch/worktree and separate lease. If its path scope overlaps an active implementation lease, it waits until the first writer releases the lease. No concurrent same-file edits.
5. OpenHands and Goose use independent read-only checkouts. OpenHands may use disposable scratch paths; Goose cannot modify the source checkout.
6. No executor receives broad repository-write permission. Publishing a commit is scoped to the dedicated task branch and expires with the job. Reviewers/testers never receive that capability.
7. Before a write-capable stage, the dispatcher checks lease owner, fencing token and expiry. A stale fencing token cannot commit, update run state or publish current evidence.
8. On crash, timeout or ambiguous API response, reconcile durable state and existing workflow runs before retry. Never blindly dispatch a duplicate.
9. If the candidate changes after tests or audit, dependent evidence for the previous candidate SHA is stale and must be regenerated.

Illustrative per-run evidence layout; actual hosted jobs have isolated filesystems:

```text
run/<run_id>/
  contract/TASK_CONTRACT.yaml
  research/gemini-cli/
  implementation/claude-code/
  patches/aider/<patch_task_id>/
  testing/openhands/
  audit/goose/
  evidence/manifest.json
```

## 6. Dispatcher and Development Run lifecycle

The dispatcher is the sole authority:

1. **Admission:** validate trusted owner event, exact control issue/repository, exact body and event type; reject edits, replay, non-owner and untrusted refs.
2. **Plan:** resolve immutable target SHA; validate contract, allowed paths, role availability, policy, budget and free-tier eligibility.
3. **Persist:** create unique Development Run and durable idempotency record before child dispatch; acquire repository/task lease with monotonic fencing.
4. **Dispatch:** launch only a fixed allowlisted workflow/job profile from trusted default-branch code. Never use user-supplied workflow names, refs, commands, matrices or permissions.
5. **Collect:** record workflow run ID, job ID, executor profile/version, timestamps, exit conclusion, candidate SHA and artifact digest. Treat model output as untrusted.
6. **Reconcile:** on success, failure, timeout or ambiguous response, read authoritative workflow and durable ledger state before retry.
7. **Verify:** compare evidence against the Task Contract and exact candidate SHA. Missing or mismatched evidence is `NOT VERIFIED`.
8. **Qualify:** derive `QUALIFIED` only when all required task-level gates pass. This does not imply Contour A acceptance.
9. **Accept:** require the separate owner/governance acceptance process. No agent can self-accept.

Illustrative Development Run record (template only):

```yaml
run_id: CDP-YYYY-NNN
task_id: CLOUD-NNN
repository: VlDMlNSh/developer-cloud-pool
target_sha: "<immutable base SHA>"
candidate_sha: "<exact implementation commit SHA>"
contract_sha256: "<sealed contract digest>"
dispatcher_run_id: "<GitHub Actions run ID>"
source_event:
  issue_number: 96
  comment_id: "<trusted source comment ID; idempotency key>"
agents:
  gemini-cli: {role: RESEARCH, status: "NOT RUN", artifact: null}
  claude-code: {role: IMPLEMENTATION, status: "NOT RUN", branch: null}
  aider: {role: PATCH, status: "NOT RUN", activation: conditional}
  openhands: {role: TESTING, status: "NOT RUN", artifact: null}
  goose: {role: AUDIT, status: "NOT RUN", artifact: null}
verification:
  ci: {status: "NOT VERIFIED", candidate_sha: null}
  qa: {status: "NOT VERIFIED", candidate_sha: null}
  security: {status: "NOT VERIFIED", candidate_sha: null}
  provenance: {status: "NOT VERIFIED", candidate_sha: null}
artifacts: []
final_status: PLANNED
```

A completed run has no template placeholders. Each artifact records URI, media type, producer, candidate SHA, creation time, SHA-256 digest, retention and verification result. A status without an authoritative workflow record or evidence artifact is not proof.

## 7. Verification and Acceptance Gates

| Gate | Authority | Minimum evidence |
|---|---|---|
| G0 — admission | Dispatcher + GitHub event metadata | Exact owner event, issue/repository identity, immutable source comment ID, trusted default-branch workflow |
| G1 — contract | Dispatcher | Schema-valid immutable contract, unique task IDs, path allowlist, one implementation owner, sealed digest |
| G2 — isolation | Runner policy + GitHub Actions | Unique job/checkout/worktree, minimal token permissions, no shared writable state, bounded timeout |
| G3 — quota/credentials | Provider adapter + owner-controlled metadata | Approved free-tier route, identity/quota ownership evidence, run budgets and scoped credential reference; no secret values |
| G4 — code quality | GitHub Actions CI | Exact-candidate-SHA build, lint, type/unit/integration tests and workflow security checks |
| G5 — runtime QA | OpenHands | Reproducible app/user-path execution with evidence tied to candidate SHA |
| G6 — independent audit | Goose + automated scanners | Security report, dependency/license/SAST/secret scan findings, permission and provenance review |
| G7 — supply-chain | CI/evidence collector | SBOM, dependency inventory, build source SHA, pinned actions/tool versions, artifact digests and provenance attestation where supported |
| G8 — governance | GitHub ruleset/PR review | Open PR, required checks, review-thread resolution, approvals as configured, no bypass |
| G9 — Contour A acceptance | Owner + independent acceptance | Working phone/desktop UI, tested routing/executors, durable state, quotas, isolation, security/governance, audit and operational evidence |

A task may become `QUALIFIED` only after task-level gates pass. Contour A cannot become `ACCEPTED` from a document, green CI, sample agent run or one completed task. UI, routing, state, quotas, isolation, security/governance and independent acceptance evidence are all mandatory.

SAST, dependency scanning, secret scanning, license inventory, SBOM, permission-boundary tests and provenance verification are requirements, not claims that all are already enabled. Each must map to an enabled tool/workflow and exact-head evidence before dispatch.

## 8. Quota, identity and cost controls

- Free-tier eligibility and account identity are explicit admission inputs; neither is inferred from a secret name or successful authentication.
- Keep provider identities and quota pools distinct. No credential rotation, cross-account fallback or arbitrary key selection to evade quotas.
- Enforce per-provider and per-run request/token/time/concurrency ceilings, hard stops and cumulative campaign budgets.
- No paid fallback. If the free route is exhausted or unavailable, stop with `BLOCKED` or `NOT RUN`.
- Four configured Gemini credential slots do not prove four distinct identities, separate quotas or an allowed four-child topology.
- Record only non-sensitive slot references and approved account/quota metadata. Never log, hash, return, upload or persist secret values.

## 9. Reuse First

Reuse existing tools and platform primitives instead of adding a new general-purpose agent framework.

| Existing capability | Decision | Contract use and limitation |
|---|---|---|
| Gemini CLI subagents | REUSE selectively | Separate research context/tools; still one parent CLI task, not proof of separate Pool workers or quota identities. Gemini CLI source is Apache-2.0; service terms/quotas are separate. |
| Claude Code hooks | REUSE as defense in depth | Hooks can observe/block lifecycle actions; they do not replace runner/OS permissions, GitHub token scope or CI. |
| Aider Architect / lint / test | REUSE for bounded patches | Conditional isolated patch-task only; local feedback is not independent CI or acceptance. |
| OpenHands automated QA | REUSE as runtime-QA adapter | Exercises actual app behavior and reports evidence; complement, not replacement, for deterministic CI. No tracked-source writes. |
| Goose subagents / tool permissions | REUSE selectively | Read/ask/deny tool classes; subagent availability depends on approval mode. Do not weaken audit permissions to enable delegation. |
| GitHub Issues, PRs, Actions and existing D1 proof harness | REUSE as platform primitives | GitHub remains source/governance/evidence authority. D1 is only a candidate durable ledger after the current proof is integrated, reviewed and separately qualified. |

No new dependencies, runtime, provider adapter or workflow is introduced by this specification. Before a tool is added to a runner image, pin its version and review license, release activity, security posture, installation footprint, permissions, data handling and free-runner compatibility.

Primary upstream docs:
- Gemini CLI subagents: https://github.com/google-gemini/gemini-cli/blob/main/docs/core/subagents.md
- Gemini CLI license / service terms: https://github.com/google-gemini/gemini-cli/blob/main/LICENSE and https://github.com/google-gemini/gemini-cli/blob/main/docs/resources/tos-privacy.md
- Claude Code hooks: https://code.claude.com/docs/en/hooks
- Aider commands / Architect: https://aider.chat/docs/usage/commands.html
- Aider lint and testing: https://aider.chat/docs/usage/lint-test.html
- OpenHands automated QA: https://docs.openhands.dev/openhands/usage/use-cases/qa-changes
- Goose subagents: https://goose-docs.ai/docs/guides/subagents/
- Goose tool permissions: https://goose-docs.ai/docs/guides/managing-tools/tool-permissions/

## 10. Repository-specific activation blockers

Rechecked on 2026-12-31:

- Cloud Pool default branch is `Основной` @ `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- `.github/workflows/next-event-controller.yml` is read-only Issue #96 owner-event attestation. It has `actions: read`, `contents: read`, `issues: read`; its entry point reports `dispatch: false`, `executionAuthorized: false`, durable admission `NOT RUN` and provider call `NOT RUN`.
- `.github/workflows/pool-supervisor.yml` is retired/heartbeat-only.
- `.github/workflows/gemini-batch-dispatch-controller.yml` was not found on the canonical Cloud Pool default branch.
- Issue #96 remains OPEN and explicitly keeps dispatch fail-closed until gates pass.
- Issues #94/#96 contain historical four-child/four-agent topology language. This five-profile design does not silently amend those contracts. A reviewed issue/schema/test migration must resolve role model and per-run fan-out before dispatch implementation.
- PR #288/#289/#290 remain OPEN/DRAFT/UNMERGED with zero formal reviews. PR #290 exact-head CI is green, but does not qualify its PR stack or enable dispatch.
- Ruleset #26550182 is ACTIVE on canonical `refs/heads/Основной`: PR requirement, deletion/non-fast-forward protection, review-thread resolution, no bypass actors.
- Cloudflare connection exposes account `c3bdc38d5b8dd4a3525add3674f4536a`; existing Pages owner account `236595d3-f486-4aff-b485-f1c06dad2ea2` remains unavailable.

Therefore all five profiles remain `NOT RUN` for live Cloud Pool execution. This document authorizes no controller, dispatch path, provider call, credential inspection, D1 write, deployment or production mutation.

## 11. Definition of Done for implementation

Before the first live child dispatch:
1. Reconcile this role model with Issues #94/#96 and publish a reviewed versioned task schema.
2. Implement the central dispatcher, trusted-source admission, immutable contract validation, repository-wide durable lease, monotonic fencing, idempotency, crash recovery and ambiguous-dispatch reconciliation.
3. Implement an Agent Registry for tool/adapter version, runner image, capabilities, permissions, quota class and qualification evidence. Unavailable profiles remain disabled.
4. Implement isolated worker workflows and unique task branches/checkouts; enforce one writer per task and conditional Aider patch dispatch.
5. Implement read-only OpenHands QA and Goose audit adapters with bounded outputs and no repository-write authority.
6. Implement provider-specific credential injection and quota enforcement with no secret-value exposure or paid/cross-account fallback.
7. Add adversarial tests for replay, duplicate events, wrong actor/issue/body/ref, stale SHA, lease contention/expiry/fencing, crash recovery, partial dispatch, ambiguous API results, missing artifacts, mismatched digest/SHA and unauthorized tool operations.
8. Pass exact-head CI, workflow security scan and independent review for the final candidate.
9. Complete trusted-main no-secret qualification without provider calls. Only then consider a separately owner-authorized bounded free-tier live qualification.
10. Complete Contour A UI, routing, durable state, quotas, isolation, security/governance, audit and independent acceptance before Contour B.

## 12. Decision

Adopt this as the **proposed target orchestration contract** for Contour A. Do not treat it as implementation, dispatch authorization, successful agent execution or acceptance. Current operational posture remains fail-closed. The next implementation pass should first reconcile Issue #96 role/fan-out semantics, then add a pure Task Contract schema/validator and adversarial no-secret tests without enabling child dispatch.
