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
- [ ] Exact-head FCC integration workflow succeeds.
- [ ] Pool Contract and applicable governance/security checks succeed.
- [ ] Independent security review is recorded.

## Explicitly not proven
This synthetic integration does not prove a live Gemini API route, provider account identity/free quota, task admission, remote browser execution, durable task state, owner-authenticated dispatch, or end-to-end Cloud Pool operation. Those remain separate qualification gates. Contour A remains NOT ACCEPTED; Contour B remains BLOCKED.
