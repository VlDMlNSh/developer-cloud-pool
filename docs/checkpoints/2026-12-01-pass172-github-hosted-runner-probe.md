# Pass 172 checkpoint — GitHub-hosted runner probe

- Date: 2026-12-01
- Base: `Основной` @ `34e8c055d20874966382a9de1b0c4ed341a667d2`
- PR #224: OPEN / DRAFT / UNMERGED; head `51f7f764446b3b4a11037a9c4807d261ca2d65f9`.
- Added read-only resource/isolation probe step to existing PR CI workflow; permissions remain contents:read; no secrets, provider calls, model SDKs or agents.
- Added pull_request trigger to manual runner-resource-probe workflow.
- Exact-head Actions query returned no runs; commit status pending with 0 statuses. Runner probe NOT RUN / NOT VERIFIED.
- Gemini and Claude Code dispatch NOT RUN. No approved default-branch controller; Issue #96 gates remain.
- No merge, deployment, secret access or paid resources.
- Next: diagnose absent Actions run and obtain actual runner probe evidence, then implement controller and durable lease gates before any agent execution.
- Full report: docs/reports/2026-12-01-pass172-github-hosted-runner-probe.md
