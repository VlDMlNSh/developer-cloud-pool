# Pass 330 — FCC child-environment injection regression coverage

Date: 2026-12-13
Status: VERIFIED for the added environment-policy regression and the exact PR-head FCC/mock-provider workflow. Contour A remains NOT ACCEPTED.

## Immutable inputs

- Contour A canonical base: `Основной` @ `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`.
- PR #255: https://github.com/VlDMlNSh/developer-cloud-pool/pull/255
- Working branch: `integration/pass306-fcc-current-canonical-2026-12-12`
- Target HEAD before the pass: `231caa7ae67b3fe5d06e2100307c35c5212b5dd2`
- Final test commit / PR head: `8ce80c11eb06b37ffd3c6a97dbe2b4767c6f7e7c`

## Scope and implementation

One test-only hardening pass. Added `test_runtime_loader_interpreter_and_credential_variables_are_not_forwarded` to `scripts/cloud_pool/test_exec_allowlist.py`.

The regression injects synthetic values for 22 disallowed variables and proves none survive the child environment projection:
- dynamic loader: `LD_PRELOAD`, `LD_LIBRARY_PATH`, `LD_AUDIT`;
- interpreter/runtime startup: `PYTHONPATH`, `PYTHONHOME`, `PYTHONSTARTUP`, `NODE_OPTIONS`, `NODE_PATH`, `BASH_ENV`, `ENV`;
- Git/SSH: `GIT_CONFIG_GLOBAL`, `GIT_CONFIG_SYSTEM`, `GIT_ASKPASS`, `SSH_AUTH_SOCK`;
- cloud / provider / repository credential-shaped keys: synthetic AWS, Cloud SDK, Kubernetes, Anthropic, OpenAI and GitHub variables.

The existing production allowlist implementation was not changed; the test makes its existing closed-world behavior explicit and guards against accidental future expansion.

## Reuse First

Decision: REUSE.

- Reused the existing `build_child_environment` policy and PR #255 FCC integration workflow.
- Python standard library `unittest` only. No package or framework added.
- The workflow already triggers for `scripts/cloud_pool/test_exec_allowlist.py`; no workflow change was needed.
- The pinned FCC source, official signed Claude Code APT release verification and loopback mock-provider integration remained unchanged.

## Exact evidence

Candidate HEAD: `8ce80c11eb06b37ffd3c6a97dbe2b4767c6f7e7c`.

- FCC Claude Launcher Mock Provider Integration run `49067697469`, job `150933805231`: SUCCESS.
  - Job checked out exact PR head `8ce80c11eb06b37ffd3c6a97dbe2b4767c6f7e7c`.
  - Environment allowlist regression suite: `Ran 12 tests`, `OK` (includes the new injection-variable test).
  - Pinned Python 3.14.10 and FCC source/lockfile installation: SUCCESS.
  - Official Claude Code release manifest signature and installed binary SHA-256 verification: SUCCESS.
  - Actual official Claude Code CLI invoked via `fcc-claude` against the loopback local mock provider: SUCCESS.
  - Sanitized bridge evidence reports `status=PASS`, `real_claude_code_cli_invoked=true`, `claude_release_manifest_verified=true`, `provider_request_count=1`, `external_provider_calls=false`, `real_credentials_used=false`, `secret_values_emitted=false`.
  - Sanitized evidence artifact ID `16657180149`, size 742 bytes, retention until 2026-12-20T04:40:07Z; ZIP SHA-256 `cc6cb44f0e9d3b76312a0dfb50e06e6f1127c2ba5ba389fe7369da6550a7b5f3`.
- Pool Contract Validation run `49067697569`, job `150933805609`: SUCCESS; workflow syntax, pinned Action references, legacy Worker/Supervisor fail-closed checks and `POOL_CONTRACT_VALIDATION=PASS`.
- GitHub PR run explicitly checked out the immutable PR head; no separate push-triggered workflow is configured for this PR. No live provider endpoint was contacted.

## Governance and security boundary

- PR #255 remains OPEN / DRAFT / UNMERGED, mergeable, based directly on canonical SHA `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`; 18 commits ahead / 0 behind after this pass.
- Formal reviews: 0. Review threads: 0. Independent security review: NOT RUN.
- FCC is pinned to commit `eb92e4c07af0d6ad8881dce1cd958c3d072c27c5`, license AGPL-3.0-only. Legal/release review remains outstanding before redistribution or network-exposed publication.
- This test does not prove host firewall isolation, credential broker correctness, provider account identity/quota, external API access, task intake, lease/fencing, durable checkpoints, runner-loss recovery or UI continuity.
- OAuth PR stack #236 → #240 → #241 → #243 → #248 → #252 remains OPEN / DRAFT / unmerged on stacked older ancestry; PR #236 is non-mergeable at its observed base. Do not treat it as integrated with the current Console or canonical branch.
- No secret values were read. All credential-shaped values in the new test are synthetic. No external provider/model request, task dispatch, merge, deployment, paid fallback or production mutation occurred. Dispatch remains disabled.

## Metrics and disposition

- Files changed: 1 test file.
- Regression tests: 11 → 12 (12/12 passed).
- Runtime code changes: 0.
- New dependencies: 0.
- Exact PR-head FCC integration: SUCCESS.
- Pool Contract Validation: SUCCESS.
- Actual engineering time: NOT MEASURED.
- Status: the environment allowlist regression and isolated CLI/FCC/mock bridge are VERIFIED at the tested scope; executor task integration remains NOT VERIFIED; Contour A remains IN PROGRESS / NOT ACCEPTED; Contour B BLOCKED.

Next bounded step: reconcile the OAuth/session branch stack onto a current-base Experience/API candidate before attempting to connect the read-only Console. Keep session/dispatch authority separate and all task execution disabled until the integration and security gates pass.

Canonical MediaHub map (Contour B remains deferred): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
