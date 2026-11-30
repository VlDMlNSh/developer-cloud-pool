# Pass 153 — GitHub runner free-tier and public-repository trust-boundary assessment

Date: 2026-11-30

## Target and scope

- Contour A only.
- Default branch `Основной` target HEAD: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Documentation base: Pass 152 continuation branch head `ed77c401a579d54d06ea136dd32852230a37123d`.
- Read-only assessment of GitHub Actions pricing, standard/larger runner availability, public repository self-hosted runner risk and existing CI workflow configuration.

## Reuse First and pricing findings

1. GitHub's Dec 16, 2025 pricing announcement was updated: the planned $0.002/min self-hosted Actions platform charge was POSTPONED. The updated announcement explicitly says standard GitHub-hosted and self-hosted runner usage in public repositories remains free. Do not treat the original proposal as current pricing.
2. Standard GitHub-hosted runners in public repositories remain free. The repository's current Pool Contract Validation workflow uses `ubuntu-24.04`, `contents: read`, pinned checkout and `persist-credentials: false`. This is appropriate for trusted CI/synthetic contract tests, not proof of a safe arbitrary-code executor.
3. Larger runners require GitHub Team or Enterprise and are not free for public repositories; reject under the no-paid-resource constraint.
4. GitHub's security guidance warns that self-hosted runners do not have a guarantee of ephemeral clean VMs and can be persistently compromised by untrusted workflow code. It recommends almost never using self-hosted runners with public repositories.

## Decision

- REUSE standard GitHub-hosted `ubuntu-24.04` for trusted CI, static validation and synthetic tests.
- DO NOT register a persistent self-hosted runner on this public repository for untrusted PR or task execution.
- DO NOT use larger runners; they are not a GitHub Free option.
- Do not repurpose the administrative Mac mini / SentinelX host; it is not the approved pool runtime.
- No qualifying dedicated disposable free executor host was evidenced in this pass.

## Existing workflow inspection

Pass152 documentation base contains Pool Contract Validation workflow blob `6cbffe3ca7ff93a7ae19a9428b157ebd0df418a0`:

- Runner label: `ubuntu-24.04`.
- Job permission: `contents: read`.
- Checkout action pinned to a full commit SHA; `persist-credentials: false`.
- Dispatch check fails if `POOL_DISPATCH_ENABLED` is literal `true`; otherwise it logs "disabled or unset". This does not prove the persistent repository variable is false.
- Static contract and synthetic harness tests run; they do not execute untrusted model-generated task code.

## Constraints and status

- GitHub public hosted runner free-tier status: VERIFIED from official GitHub documentation/changelog.
- Larger runner free eligibility: NOT AVAILABLE on GitHub Free.
- Self-hosted runner safety on public repository: REJECTED for untrusted execution based on GitHub security guidance.
- Dedicated disposable executor host: NOT VERIFIED / NOT FOUND in this bounded pass.
- No code changes, runner registration, runtime install, host policy change, workflow privilege change, secret reads, provider calls, dispatch, untrusted task execution, deployment, merge, production mutation or paid resource creation.
- D1 NOT RUN; Gemini roles NOT RUN; Claude Code NOT RUN.
- Current detailed ruleset and persistent `POOL_DISPATCH_ENABLED` value: NOT VERIFIED.
- Actual engineering time: NOT MEASURED.

## Status

- Pricing/free-tier source review: VERIFIED.
- Standard hosted CI baseline: VERIFIED at workflow-definition level.
- Dedicated executor substrate: NOT VERIFIED.
- CODE executor: NOT QUALIFIED.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: DEFERRED.

## Next bounded step

Continue only with trusted synthetic contract work or obtain a separately authorized free disposable executor substrate with verifiable isolation, egress policy, artifact export, teardown and attestation. Do not attach a persistent self-hosted runner to this public repository.

## Official sources

- GitHub Actions pricing update (including postponement correction): https://github.blog/changelog/2025-12-16-coming-soon-simpler-pricing-and-a-better-experience-for-github-actions/
- GitHub Actions billing and usage: https://docs.github.com/en/actions/concepts/billing-and-usage
- GitHub runner pricing: https://docs.github.com/en/billing/reference/actions-runner-pricing
- GitHub secure use reference: https://docs.github.com/en/actions/reference/security/secure-use
- GitHub self-hosted runner setup warning: https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/add-runners

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
