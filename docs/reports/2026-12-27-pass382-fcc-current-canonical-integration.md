# PASS382 — FCC executor current-canonical integration

Date: 2026-12-27

## Target and scope
- Canonical base SHA: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Working branch: `integration/pass382-fcc-current-canonical-2026-12-27`.
- Scope: port the previously verified, no-secret FCC + official Claude Code CLI + local mock-provider integration slice from PR #255 onto the current canonical base.
- This is a code-only integration candidate. It does not enable task admission, live provider calls, GitHub workflow dispatch, deployment, or production mutation.

## Reused implementation
Source: PR #255, branch `integration/pass306-fcc-current-canonical-2026-12-12`, previously reported source HEAD `8ce80c11eb06b37ffd3c6a97dbe2b4767c6f7e7c`.
- `.github/workflows/fcc-claude-launcher-mock-provider.yml`
- `scripts/cloud_pool/exec_allowlist.py`
- `scripts/cloud_pool/test_exec_allowlist.py`
- `scripts/cloud_pool/test_fcc_claude_bridge.py`

The workflow pins FCC source commit `eb92e4c07af0d6ad8881dce1cd958c3d072c27c5`, checks its source/lockfile hashes and AGPL-3.0-only license marker, installs the official Claude Code CLI and verifies its signed release manifest and binary checksum. The bridge invokes the real `fcc-claude` launcher against a loopback-only synthetic OpenAI-compatible mock provider.

## Security boundary
- GitHub workflow permission is `contents: read`.
- No repository secrets or real provider credentials are read or passed.
- The Claude child environment is explicitly allowlisted; provider and GitHub credentials are excluded.
- Provider endpoint and credentials are synthetic and loopback-only.
- No external model-provider request is made.
- FCC is AGPL-3.0-only; legal review remains required before redistribution or network-exposed publication.

## Reuse First
Reuse the already pinned FCC upstream implementation and official Claude Code CLI verification workflow. No new runtime dependency or new provider integration was introduced in this pass.

## Definition of done
- [ ] Current-canonical PR created from exact base SHA above.
- [x] Exact-head FCC integration workflow succeeds: final exact-head push run [52156991113](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52156991113), job [161280849532](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52156991113/job/161280849532), exact head `b684e3496ab159d4ab123b4995ff53afdf414873`.
- [x] Pool Contract Validation succeeds on PR head: run [52156680077](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52156680077).
- [ ] Independent security review is recorded.

## PASS382 evidence read-back
- PR: [#287](https://github.com/VlDMlNSh/developer-cloud-pool/pull/287), OPEN / DRAFT / UNMERGED; base `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`; final head `2a70305afdc0d770bf03ef02e42bca6b83cefabc`.
- PR-triggered FCC run [52156645034](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52156645034) was cancelled by the concurrency group when the exact-head push run started; the push run succeeded.
- PR-triggered Pool Contract run [52156680077](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52156680077) completed SUCCESS on the final PR head.
- Final artifact [17994823583](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52156991113) was downloaded and inspected. ZIP size 742 bytes; GitHub digest `sha256:972f215a722c75fb4c1ddeb519600966539badb9736c483730a11305cf2a20d6`; evidence JSON SHA-256 `c431c0ce5d23d1b13275b6ea4dfe7aa8544f0d0b87ffad083d5f842b0effa5b9`.; expires 2027-01-03.
- Sanitized evidence confirms official Claude Code CLI `2.1.352`, signed release manifest and binary checksum verification, actual `fcc-claude` invocation, FCC proxy authentication, one streaming request to the loopback mock provider, and no real credentials/external provider calls/paid fallback/secret emission.

## Gemini provider support in the exact pinned FCC source
The exact FCC commit pinned by this workflow (`eb92e4c07af0d6ad8881dce1cd958c3d072c27c5`) was inspected directly. Its provider catalog contains a native `gemini` descriptor with `credential_env="GEMINI_API_KEY"` and Google AI Studio base URL `https://generativelanguage.googleapis.com/v1beta/`; the source tree also contains Gemini API handlers/core modules. This confirms that the pinned FCC release includes Gemini provider support. The PASS382 mock bridge still uses a synthetic custom OpenAI-compatible provider, so it does not yet qualify the FCC Gemini adapter, live Gemini credentials, free quota, or model selection. A separate Gemini-compatible mock contract and then a gated live free-tier canary are required.

## Explicitly not proven
This synthetic integration does not prove a live Gemini API route, provider account identity/free quota, task admission, remote browser execution, durable task state, owner-authenticated dispatch, or end-to-end Cloud Pool operation. The candidate was created from canonical base SHA. Final tested code/workflow head was re-read after CI; the subsequent report-only commit does not alter executable files. Those remain separate qualification gates. Contour A remains NOT ACCEPTED; Contour B remains BLOCKED.
