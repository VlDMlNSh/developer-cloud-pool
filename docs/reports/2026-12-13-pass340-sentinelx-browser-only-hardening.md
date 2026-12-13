# PASS340 — SentinelX browser-only capability boundary hardening

Date: 2026-12-13

## Status

- Implementation: **SUCCEEDED** on the PR #266 working branch.
- Exact-head CI: **VERIFIED** on `d22db8021f6f3e114931da3736dd0b4b334d1b6d`.
- SentinelX static contract tests: **10/10 PASS**.
- Pool Contract Validation: **PASS**; all workflow YAML parsed.
- Gemini three-role qualification of Cloud Pool PR #266: **NOT RUN**.
- Live SentinelX enrollment / remote capability verification / Agent Browser smoke: **NOT RUN**.
- Contour A: **NOT ACCEPTED**. Contour B: **BLOCKED**.

## Target and scope

- Base branch: `Основной` @ `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`.
- PR #266: [feat: add SentinelX-managed ephemeral GitHub runner](https://github.com/VlDMlNSh/developer-cloud-pool/pull/266).
- Working branch: `ops/sentinelx-ephemeral-runner-pass338-2026-12-13`.
- Previous feature head: `bf227e15b5038ff9c7d2f5db959fd09f5039bd60`.
- Final feature head: `d22db8021f6f3e114931da3736dd0b4b334d1b6d`.
- PR remains OPEN / non-draft / UNMERGED; mergeable=true; 16 commits ahead, 0 behind; four files changed.
- No changes to the default branch.

## Security review and correction

### Finding

The pinned SentinelX Core policy implementation was inspected at immutable commit `5ea199dfbfe8da1b11f1013c51dd628775ee98ce`.

- `allowed_commands` constrains only the `exec` operation; it is not a global operation allowlist.
- The Core registry includes separate operations for service/restart, file edit, upload, file transfer, filesystem read/list/search, project snapshot, Git, audit read and filesystem mutation.
- The default file path policy is empty in the Policy model, so filesystem primitives do not resolve arbitrary paths by default. However, non-browser operations remained registered/advertised, and operations such as audit read and upload/transfer were not constrained by `allowed_commands`.
- The original runner policy therefore exposed more SentinelX operation surface than the browser-only workload required.

### Remediation

The workflow now stages a minimal explicit policy:

- Disable every registered non-browser operation: `service`, `restart`, `script_run`, edit/upload/file-export operations, `read`, `list`, `search`, `project_snapshot`, `git`, `read_audit`, `move`, `copy`, `delete`, `chmod`, and `chown`.
- Preserve only mandatory SentinelX introspection (`ping`, `capabilities`, `state`, `help`) and constrained `exec`.
- `exec_mode: strict`; `allowed_commands` contains only `agent-browser`.
- Explicitly set `file_ops.paths: []`; remove the unnecessary service-control declaration.
- No sudo grant; installer receives `SENTINELX_SKIP_SUDO=1`.

### Installer-log hygiene

- Set `umask 077` before redirecting installer output to the temporary log.
- Delete the log after successful install, on install failure, and again in unconditional teardown.
- The log is never uploaded, cached, or included in workflow output.

## Verification evidence

- SentinelX workflow run `49082970088`: COMPLETED / SUCCESS on final head.
  - Job `150981935688`: SUCCESS.
  - Log confirms `Ran 10 tests`, `OK`.
  - Enrollment job `150981987047`: SKIPPED on PR event, as designed.
- Pool Contract Validation run `49082970093`: COMPLETED / SUCCESS on final head.
  - Job `150981935832`: SUCCESS.
  - All six workflow YAML files parsed successfully.
  - `POOL_CONTRACT_VALIDATION=PASS`.
  - `POOL_DISPATCH_ENABLED=false`.
- Final workflow blob: `5372a1b5ba43a15dae59cf00da16f846c278b945`.
- Final test blob: `1b7c47b5cb3f7d187b27dba01457ca33ff3b869f`.
- Core source reviewed:
  - commit `5ea199dfbfe8da1b11f1013c51dd628775ee98ce`;
  - `src/sentinelx_core/policy.py` blob `dc07650f4096eecf8b32622d2ffc7a2415e5b322`;
  - `src/sentinelx_core/handlers/__init__.py` blob `850ed5b8f6181e6e3c5844c50b81401c16f5f8ce`;
  - `config.example.yaml` blob `a0f5ab496a44397b8f80c89b5070ea6c6f3dfa48`.

## Approved Gemini controller check

- The approved controller is in [MediaHub OS](https://github.com/VlDMlNSh/mediahub-os/blob/main/.github/workflows/gemini-batch-dispatch-controller.yml), not in Cloud Pool.
- MediaHub main SHA: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`; controller blob `7799f0fc713c5bd772ce6820df40a926a83445c8`.
- Controller's three-agent mode resolves and validates a SHA in the MediaHub repository and sends fixed MediaHub tasks. It cannot safely target Cloud Pool commit `d22db8021f6f3e114931da3736dd0b4b334d1b6d`; no agent task was dispatched against the wrong repository.
- A non-launching `/probe` was posted to Issue #301 and verified:
  - Controller run `49082761722`.
  - Probe job `150981276310`: SUCCESS.
  - Context assertion job `150981297194`: SUCCESS.
  - Verified `issue_comment`, Issue #301, owner association `OWNER`, trusted workflow ref on `refs/heads/main`.
  - Readiness and dispatch jobs `150981277441` and `150981277686`: SKIPPED.
  - No transport/HMAC/provider secrets mapped; no Gemini call or child dispatch.
- Three-role security qualification of Cloud Pool PR #266: **NOT RUN**. Do not use the MediaHub controller's fixed tasks as if they were a Cloud Pool review.

## Governance and runtime boundary

- Cloud Pool ruleset `26550182`: active on `Основной`; pull-request required; zero approving reviews required; review-thread resolution required; no bypass actors; current user cannot bypass.
- PR #266: 0 formal reviews and 0 review comments at read-back; no unresolved review threads observed. No merge attempted.
- SentinelX Free inventory: 0 active / 1 available; all three physical hosts remain disabled.
- Actions secret presence: **NOT VERIFIED** through the available read interface. No secret values were accessed.
- No enrollment code minted or consumed; no runner dispatch; no SentinelX host enrolled; no live capability readback; no Agent Browser remote smoke; no deployment, paid fallback, merge or production mutation.

## Residual gaps / risks

1. **Independent automated security review of Cloud Pool PR #266 is NOT RUN.** The currently approved controller targets MediaHub OS and cannot accept a Cloud Pool SHA.
2. **Live bridge qualification is NOT RUN.** The runner workflow's local checks do not prove that the SentinelX host connected to the hub, exposed the expected capabilities, or executed the browser policy remotely.
3. **Actions secret presence is NOT VERIFIED.** Secret values were not read.
4. Effective Cloud Pool ruleset is verified; branch-protection endpoint itself returns 403 to the connected read integration. No merge was attempted.

## Metrics

- Engineering time: not measured; no factual duration claimed.
- Contract tests: 10/10.
- Pool contract validator: PASS.
- Workflow syntax: PASS across six workflows.
- Security findings corrected: overbroad SentinelX operation surface; temporary installer log permission/retention.
- Runtime tests and Gemini three-role review: NOT RUN.

## Next mission

Create or obtain an approved, least-privilege independent security qualification route that can review Cloud Pool PR #266 at immutable SHA without reusing the MediaHub controller's fixed MediaHub tasks. Then verify the final review evidence and effective integration gates. Only after the workflow is on the default branch and ready for one bounded run should the owner create a one-time SentinelX enrollment code and place it directly in Actions secret `SENTINELX_ENROLL_CODE`.

Do not dispatch the SentinelX runner, mint an enrollment code, or start Contour B in this pass.
