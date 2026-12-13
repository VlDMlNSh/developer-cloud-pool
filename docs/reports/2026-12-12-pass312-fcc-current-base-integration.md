# Pass 312 — FCC / Claude Code executor current-base integration

Date: 2026-12-12  
Repository: https://github.com/VlDMlNSh/developer-cloud-pool  
Working branch: `integration/pass306-fcc-current-canonical-2026-12-12`  
Base SHA: `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`

## Objective

Port the previously verified real Claude Code CLI → FCC → local mock-provider integration from stale PR #253 onto the current Cloud Pool canonical base without force-pushing, changing canonical, reading secrets or invoking an external provider.

## Reuse First

ADAPT existing implementation from PR #253. Reuse:
- FCC source commit `eb92e4c07af0d6ad8881dce1cd958c3d072c27c5` with project and lockfile hashes;
- official Claude Code signed APT installation, detached release-manifest signature verification and installed binary checksum verification;
- `fcc-claude` native launcher and loopback FCC proxy;
- `scripts/cloud_pool/exec_allowlist.py` child environment boundary;
- isolated ephemeral GitHub-hosted Ubuntu runner and local OpenAI-compatible mock provider.

FCC license: AGPL-3.0-only. No new runtime dependencies. Legal/release review remains required before redistribution or network-exposed publication.

## Prior evidence

Original PR #253 head `404b5cbbdf5e94acb845c1de71da114b35518439`:
- FCC integration workflow `48819378982`: SUCCESS; job `150103785816`: SUCCESS.
- Pool Contract Validation `48819378933`: SUCCESS; job `150103744502`: SUCCESS.
- Integration steps all succeeded, including signature verification, invocation of official Claude Code CLI through `fcc-claude`, local mock provider request, and sanitized artifact upload.
- Artifact `16539748506`, 742 bytes, expires 2026-12-18.
- No live provider call or real credential was used.

This proves only the local mock-provider executor bridge, not provider eligibility, account identity, free quota, durable task state, Jarvis UI, runner recovery or end-to-end Cloud Pool acceptance.

## Current-base port

- New branch was created from current canonical `Основной` at `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`.
- Ported the workflow, environment allowlist, integration test, Pass 305/306 reports and continuation checkpoint.
- Preserved the current canonical Context Window and appended this Pass 312 record; did not replace it with an older context snapshot from PR #253.
- No changes to canonical branch, existing PR #253 or PR #254.
- No force-push or history rewrite.

## Security boundary

- Workflow permissions: `contents: read`; checkout credentials are not persisted.
- FCC server binds to loopback; test provider is local.
- Synthetic credentials only; provider/API secrets are not read or passed.
- Child environment is constructed from a strict allowlist.
- Only sanitized evidence JSON is uploaded for seven days.
- No dispatch, live provider call, deployment or production mutation.

## Verification state

- Source read-back from PR #253: VERIFIED.
- New branch created from exact current canonical SHA: VERIFIED.
- Current-base file transplant: IMPLEMENTED; post-write readback verified for workflow, test, environment allowlist, checkpoint, report and Context Window.
- Final exact-head CI on `1987a75df7b05f6eca52db65bbd25ffbee3ebdf2`: Pool Contract Validation run `48949332222` SUCCESS / job `150552559424`; FCC integration run `48949332217` SUCCESS / job `150552563176`. All integration steps succeeded, including official signed CLI installation and signature verification, actual CLI invocation through FCC to the loopback mock provider, and sanitized evidence upload.
- Final artifact `16606091993`, 742 bytes, SHA-256 `dac92ad34517a6eafaad9715c7c5713c3f8153bc5a4774d7f5138b9b94862f21`; retention until 2026-12-19.
- Earlier exact-head port CI on `661b5aa12997ae52f50b48e5bf3ca23163b225d7` also passed: Pool Contract `48949202054`, FCC integration `48949202059`, artifact `16606216217`.
- At the final pre-report read-back (head `1987a75df7b05f6eca52db65bbd25ffbee3ebdf2`), PR #255 compared 11 commits ahead / 0 behind from exact canonical base. A subsequent report-only commit advanced the head; current PR metadata is recorded in the PR itself.
- No local test run; hosted exact-head integration and contract checks are the evidence.
- Independent security review: NOT RUN.
- Provider account/plan/terms/free-quota eligibility: NOT VERIFIED.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Next step

Verify exact-head FCC and pool-contract Actions runs, inspect the sanitized evidence, and request independent security review. Do not enable a live provider route until account identity, terms, quota and authorization are verified without reading secret values.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
