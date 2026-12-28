# PASS390 — Google Colab auxiliary compute decision

Date: 2026-12-28
Status: VERIFIED (architecture decision and documentation); NOT RUN (Colab runtime)

## Frozen refs
- Cloud Pool canonical `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- MediaHub canonical `main`: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`.
- Documentation branch: `docs/pass372-current-runtime-and-persistent-host-audit-2026-12-27`.
- Architecture decision commit: `db93093f5a53968143534e891ab7dd4c6e0ec3c6`.
- Context Window commit: `c929d2b345be959bef35e65dc1d04c5ebc741331`.

## User question and decision
Question: can Google Colab provide virtual hardware for this project?

Decision: yes, as an optional human-started interactive notebook for bounded experiments; no, as an unattended/persistent Cloud Pool executor, remote agent host, public service, or scheduler target.

Google's official FAQ documents dynamic, unpublished resource limits; no guaranteed GPU/TPU availability; idle termination and a maximum free runtime of up to 12 hours depending on availability/usage. Google's Russian FAQ specifically warns remote management (SSH/RDP) and bypassing the notebook UI for primarily web-interface interaction may be suspended. We will not work around these restrictions.

Sources:
- https://research.google.com/colaboratory/intl/ru/faq.html
- https://research.google.com/colaboratory/faq.html

## Project boundary
- Cloud Pool admission/control, task state, quotas, provenance, audit and reconciliation remain in GitHub/D1.
- Orchestrated executors for Contour A remain on ephemeral GitHub-hosted Actions runners.
- Colab is outside the dispatcher; no automatic Cloud Pool -> Colab dispatch or credential bridge.
- Allowed only for manually initiated interactive model/data/media experiments on sample or non-sensitive data; export reproducible notebook/scripts/results to reviewed GitHub artifacts.
- No secrets, production credentials, private signing keys, sensitive media, durable state, SSH/RDP, tunnels, remote-control agents, web hosting, or always-on endpoints in Colab.

## Current GitHub state
- Cloud Pool D1 PR #288 OPEN/DRAFT/UNMERGED, head `6f9b263d135c217a83770ac7325f56cddd4e6488`.
- Cloud Pool docs PR #283 OPEN/DRAFT/UNMERGED.
- MediaHub PR #767 OPEN/DRAFT/UNMERGED, head `7304f3877c33984f806535cca5d93fd0fe4c2efc`.
- Cloud Pool Issue #96 OPEN.
- Latest Pool Supervisor run [52247233380](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52247233380) succeeded on canonical SHA, but this is retired heartbeat-only workflow, not executor readiness.

## Verification and limitations
- Documentation-only ADR created: `docs/architecture/ADR-COLAB-AUXILIARY-COMPUTE.md`.
- Context Window updated.
- No application code changed.
- No Colab account, notebook runtime, GPU/TPU allocation or integration was provisioned or tested: NOT RUN.
- No secrets read, provider calls, live dispatch, deployment, D1 hosted write, or production mutation.
- No new dependencies.

## Metrics
- Files added: 1 ADR, 1 report, 1 checkpoint.
- Files updated: 1 Context Window.
- Test suites: NOT RUN (documentation-only decision).
- Actual elapsed time: not instrumented.
- No matching Actions run was returned for this docs-only branch update; CI NOT RUN (documentation-only scope).

## Risks and blockers
- Colab resources and runtime duration are best-effort; unsuitable for dependable unattended workers.
- Cloud Pool durable admission/sender/reconciliation remains the critical path.
- Independent security qualification remains outstanding.
- Contour A NOT ACCEPTED; Contour B BLOCKED.

## Next
Return to Cloud Pool Issue #96 and D1 PR #288: qualify owner-authenticated admission, hosted durable write/idempotency and lease/fencing, then implement the sender and result reconciliation. Do not introduce Colab into executor routing.
