# Pass 306 — official Claude Code CLI through FCC against a local mock provider

Date: 2026-12-11  
Repository: https://github.com/VlDMlNSh/developer-cloud-pool  
PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/253  
Branch: `feat/pass305-real-fcc-launcher-mock-provider-2026-12-11`  
Canonical base: `Основной` at `c0ab6a2e610901e3f070c59e895897416416c9a1`

## Scope and result

**VERIFIED:** the official Claude Code CLI installed from Anthropic's signed APT repository was invoked through the real pinned FCC `fcc-claude` launcher, through the FCC loopback proxy, to a local OpenAI-compatible mock provider. The CLI returned exactly `bridge-ok`.

This closes the Pass 305 limitation where the launcher was real but the child `claude` executable was a test double. No live model-provider inference was performed.

## Implementation

- Reused the official signed APT installation pattern and release-signature verification already present in the earlier Cloud Pool runner-qualification work (PR #116); did not introduce an alternate installer.
- Verified Anthropic release signing-key fingerprint: `31DDDE24DDFAB679F42D7BD2BAA929FF1A7ECACE`.
- Installed package `claude-code=2.1.332-1` on an ephemeral standard `ubuntu-24.04` GitHub-hosted runner.
- Verified the detached GPG signature on the versioned release manifest and verified the installed executable SHA-256 against the signed `linux-x64` manifest entry.
- Kept install-time HOME and test HOME isolated and temporary. Updater and telemetry/error-reporting toggles were disabled for the CLI test.
- Invoked `fcc-claude -p "Reply with exactly: bridge-ok" --output-format text`; the child executable resolved through PATH to the same installed binary whose checksum was verified.
- Constrained `ANTHROPIC_BASE_URL` to `127.0.0.1`; FCC used only synthetic proxy/upstream credentials in a private temporary profile. The local mock provider observed one authenticated request on the expected model route and returned the expected completion.
- The test asserts the Claude client environment does not contain `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GITHUB_TOKEN`, or `GH_TOKEN`. No credential values are printed or uploaded.

## Exact-head evidence

Initial implementation head: `f11fe67957ccb017d04fe8943b536523e78d537a`.

- FCC integration workflow run **48818961200**: SUCCESS; job **150102301194**: SUCCESS.
  - Run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48818961200
  - Runner interval: 2026-12-11 15:54:54Z–15:55:43Z (49 seconds, from Actions timestamps).
  - Sanitized artifact ID **16540184615**, 742 bytes, seven-day retention.
  - Artifact archive SHA-256: `388770ca1f7171b56ca69b8b29835f0360c0d491b820e44f71c6514abe5fc902`.
  - Artifact: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48818961200/artifacts/16540184615
- Pool Contract Validation run **48818961148**: SUCCESS on the same head.
- Sanitized integration output: `status=PASS`, `real_claude_code_cli_invoked=true`, `claude_release_manifest_verified=true`, `provider_request_count=1`, `external_provider_calls=false`, `real_credentials_used=false`, `secret_values_emitted=false`.

Documentation commits and workflow path-filter changes follow the implementation run; the updated workflow includes the Pass 306 report, checkpoint and Context Window in its path filter so the final documentation head receives a fresh exact-head integration run. Its run ID is recorded in the PR evidence comment after completion.

## Reuse First and governance

- Reuse: pinned FCC source `eb92e4c07af0d6ad8881dce1cd958c3d072c27c5`, existing Cloud Pool environment allowlist, existing official Anthropic APT/signature-verification procedure, standard GitHub-hosted Ubuntu runner.
- FCC remains `AGPL-3.0-only`; legal/release review is still required before redistribution or network-exposed publication. This ephemeral CI test does not grant that approval.
- PR #253 remains DRAFT / OPEN / UNMERGED. No merge, deployment, live provider call, provider secret read, or production dispatch occurred.
- Active ruleset `26550182` targets `refs/heads/Основной`; PR required, deletion/non-fast-forward blocked, review-thread resolution required, required approval count 0. No formal PR review is present.

## Evidence boundary and remaining work

- **VERIFIED:** signed official Claude Code CLI → real FCC launcher → FCC loopback proxy → local mock provider, one request, expected response.
- **NOT RUN:** live external provider canary, account/plan/free-quota eligibility check, real provider credentials.
- **NOT VERIFIED:** Jarvis task intake/status connection, actual repository coding task, durable state/recovery, authenticated hosted UI, mobile/desktop E2E, independent security review and complete Contour A acceptance.
- Contour A remains **NOT ACCEPTED**. Contour B remains **BLOCKED** until Contour A is accepted.

## Next critical step

Select one existing provider credential by its documented secret name and verify provider account/plan, API terms and free-quota eligibility without reading the secret value. Only after those checks and an explicit permitted route should a bounded live canary be considered. In parallel, reconcile the Jarvis OAuth/task-intake stack against current canonical HEAD before connecting this executor.
