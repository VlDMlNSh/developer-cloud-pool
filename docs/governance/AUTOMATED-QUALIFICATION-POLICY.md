# Automated Engineering Qualification Policy

**Effective:** 2026-12-13  
**Scope:** Cloud Development Pool, Contour A  
**Authority:** This document supersedes earlier operational wording that made a person-based review stage a prerequisite for engineering progress or Contour A qualification.

## 1. Operating rule

Cloud Development Pool uses an automated, evidence-based engineering workflow. No manual reviewer assignment, person-based approval stage, or external review appointment is a project prerequisite for:

- implementation and maintenance;
- pull-request creation and iteration;
- unit, integration, contract, regression, security and static-analysis checks;
- GitHub Actions CI;
- cross-validation by the four agent roles;
- protected Preview deployment where the platform and deployment policy permit it;
- runtime, mobile, desktop and E2E verification;
- automated component qualification;
- correction of defects and continuation to the next engineering task.

Do not pause a task, request a reviewer, or add a person-based gate merely because a PR has no reviewer activity. Do not repeat such a request in checkpoints, reports, task contracts, or /next responses.

## 2. Automated verification responsibilities

Use the available automated verification channels:

1. **Agent 1 — Research & Implementation:** research, design and implementation.
2. **Agent 2 — Testing & Quality Engineering:** test design, execution, regression and contract validation.
3. **Agent 3 — Security & Governance:** threat analysis, permission boundaries, secret isolation, provenance and policy validation.
4. **Agent 4 — Architecture & Performance:** alternative designs, architecture consistency, performance and cost analysis.
5. **CI and static tooling:** reproducible builds, tests, lint, dependency and supply-chain checks, workflow validation and policy enforcement.
6. **Runtime evidence:** Preview smoke tests, API checks, persistence/recovery checks, browser E2E and mobile/desktop qualification.

The implementing agent must not be the sole source of evidence for its own change. Assign distinct task contracts and preserve each agent's run ID, target SHA, output artifact digest and verification result. A missing agent is recorded as NOT RUN for that agent only; continue all safe work that does not depend on it.

## 3. Qualification and evidence

A result may be marked VERIFIED or QUALIFIED only when the corresponding automated evidence exists and is tied to the exact target SHA. Record:

- target and resulting SHA;
- changed paths and diff;
- test commands, totals and outcomes;
- exact-head CI run IDs and conclusions;
- agent task/run IDs and artifact digests;
- security and provenance findings;
- Preview URL and runtime/E2E evidence when deployed;
- unresolved defects, risks and explicit NOT VERIFIED items.

Automated checks must be genuinely executed. Do not fabricate distinct agent identities, account separation, provider availability, successful runs, or runtime results. Preserve fail-closed behavior where a security or authority boundary is not proven.

## 4. Governance boundaries

This policy does not authorize bypassing repository rulesets, branch protections, issuer/capability checks, least-privilege controls, or provenance requirements. Do not forge approvals or weaken controls to make a workflow pass.

Do not introduce a manual reviewer requirement as a project gate. If an effective platform rule unexpectedly prevents one specific repository operation, continue implementation, tests, automated qualification and permitted Preview work on the working branch; record the exact blocked operation and the verified rule. Do not convert that limitation into a general stop on engineering progress.

Production changes, billing changes, credential access, and authority changes remain subject to their existing explicit authorization boundaries. This policy does not grant those permissions.

## 5. Historical documentation precedence

Older reports may contain historical statements about pending reviews, reviewer counts, or proposed review gates. Those statements are retained only as historical records of what was reported at that time. They are not current operating requirements and must not be copied forward as blockers, acceptance criteria, or next actions.

For current and future work, use this policy together with the latest verified repository state. Replace obsolete forward-looking review gates with automated agent/CI/runtime evidence. Do not rewrite historical evidence or claim that a past review occurred when it did not.

## 6. Required wording in future engineering records

Use:
- "automated cross-validation";
- "agent verification";
- "CI evidence";
- "security checks";
- "runtime qualification";
- "automated qualification status".

Do not create a task, blocker, acceptance criterion, or owner action requiring a person to review a PR. Do not ask the owner to find, assign, or wait for a reviewer.

## 7. Contour A acceptance

Contour A acceptance is based on the technical acceptance criteria and verifiable operational evidence: working console, authorized control plane, durable scheduling, qualified executors, isolated routing and quotas, persistent state, recovery, artifact provenance, audit, security checks, and mobile/desktop E2E operation.

The qualification process is automated through the agent pool, CI and runtime tests. A person-based review stage is not an additional acceptance criterion.
