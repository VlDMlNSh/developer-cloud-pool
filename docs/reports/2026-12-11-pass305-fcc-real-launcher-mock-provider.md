# Pass 305 — real FCC Claude launcher mock-provider integration

Date: 2026-12-11  
Status: **VERIFIED** for FCC launcher → local proxy → mock-provider path; **NOT VERIFIED** for the real Claude Code binary or external provider calls.

## Immutable scope

- Canonical target before changes: `Основной` @ `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- PR: [#253](https://github.com/VlDMlNSh/developer-cloud-pool/pull/253), draft and unmerged.
- Pass 305 PR head when exact-head tests ran: `36ee3ca63437b1d18b5b7598e55c7bcf0fcfab42`.
- Compute: standard GitHub-hosted `ubuntu-24.04` runner only. No self-hosted host, physical server, paid runner, external inference service or persistent VM.

## Implementation

- Reused the existing Cloud Pool child environment allowlist.
- Pinned FCC source to `eb92e4c07af0d6ad8881dce1cd958c3d072c27c5`, checked its project and lockfile hashes, and installed it under Python `3.14.10`.
- Started the actual FCC server on loopback under a temporary private HOME.
- Invoked the installed `fcc-claude` entrypoint. Its resolved `claude` binary was a controlled mock executable.
- The mock executable sent one synthetic Anthropic Messages request through the real FCC proxy. FCC validated proxy auth and routed the request to a local OpenAI-compatible mock provider using a synthetic API credential.
- The mock-provider response `bridge-ok` was returned through FCC and validated by the launcher test.
- Evidence checks confirmed exactly one provider request, expected local route/model/message, valid synthetic upstream auth, no provider credential forwarded to the Claude child and no secret values emitted.
- Only a 649-byte sanitized JSON result was uploaded. No FCC profile, server log or credential-bearing file was retained.

## Verification

| Check | Result | Evidence |
|---|---|---|
| FCC launcher integration | **SUCCESS** | [Run 48796672810](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48796672810), job `150023531662` |
| Pool contract / workflow validation | **SUCCESS** | [Run 48796672737](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48796672737), job `150023531472` |
| Sanitized artifact | **Uploaded** | [Artifact 16527308163](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48796672810/artifacts/16527308163) |
| Artifact archive digest | **Recorded** | `sha256:17d9b89514022ba2907c496ff1c55b51f3b2a5bf2c3f75a52f599347f7a10aa3` |

Both workflows ran on exact PR head `36ee3ca63437b1d18b5b7598e55c7bcf0fcfab42` and completed successfully. The FCC job ran from 13:54:13Z to 13:54:32Z (about 19 seconds from Actions timestamps). Engineering authoring time was not measured.

## Non-claims and remaining blockers

This is **not** a real Claude Code CLI smoke test: the Claude executable was intentionally a mock. It proves the actual FCC launcher and provider adapter path, not Claude Code's behavior against FCC. No existing user API key or provider account was exercised, and no live API/quota eligibility was verified.

Still NOT VERIFIED / NOT RUN:
- real Claude Code CLI through FCC;
- free API route, provider account identity, quota and terms for a selected existing key;
- actual repository coding task on an ephemeral runner;
- durable task state, cancellation/recovery and result presentation in Jarvis;
- authenticated hosted Jarvis UI and mobile/desktop E2E;
- independent security review and Contour A acceptance.

No secrets were read, no external model call was made, no deployment occurred and no PR was merged.

## Reuse First and licensing

Reused pinned upstream FCC, its native `fcc-claude` launcher, the existing Cloud Pool child environment allowlist and standard ephemeral GitHub-hosted runner. No new third-party runtime dependency was added. FCC is AGPL-3.0-only; legal review remains a release gate before redistribution or network-exposed publication.

## Next critical step

Install and verify the signed official Claude Code CLI in this same current-base workflow, then invoke the **real CLI** through `fcc-claude` against the local mock provider. After that, qualify one existing provider account/key with no secret reads and one bounded live request. Do not start broad agent dispatch or Contour B.

Canonical MediaHub map (separate project; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
