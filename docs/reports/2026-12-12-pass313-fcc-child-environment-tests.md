# Pass 313 — FCC child environment policy regression tests

**Date:** 2026-12-12  
**Scope:** Add deterministic adversarial unit coverage for the existing FCC child-process environment allowlist. No runtime policy changes, provider calls, dispatch, deployment or merge.

## Target and ancestry

- Cloud Pool canonical Основной at start: `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`.
- Implementation branch: `integration/pass306-fcc-current-canonical-2026-12-12`.
- Parent implementation PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/255.
- Code/workflow commit with tests: `b29c91d405586a18c4b721c72267d543012d5146`.
- PR #255 remains OPEN / DRAFT / UNMERGED; no review submissions at last check.

## Reuse First

The tested policy is a narrow process-environment filter, filesystem ownership/mode validator and PATH validator. Python standard library (`os`, `stat`, `pathlib`, `unittest`) is sufficient. No third-party dependency or external OSS component was introduced; adding one would expand the dependency and supply-chain surface without improving this bounded policy test.

## Change

- Added `scripts/cloud_pool/test_exec_allowlist.py` with 11 adversarial tests.
- Wired the test into `.github/workflows/fcc-claude-launcher-mock-provider.yml` immediately after checkout, before FCC/Claude installation.
- Added the test path to the workflow trigger filter.
- Runtime allowlist implementation was not changed.

Coverage includes environment-key filtering (including synthetic API/GitHub credential-shaped variables), required PATH/HOME, absolute/root-owned/unique PATH entries, writable and non-private HOME, XDG containment and privacy, control-character rejection, and valid canonicalization.

## Verification

- Local Python unittest run against the reviewed allowlist implementation: **11 passed / 0 failed**.
- Exact-head Pool Contract Validation run `48954151918`: SUCCESS.
- Exact-head FCC integration run `48954151996`: SUCCESS.
- The new allowlist test step itself completed SUCCESS in run `48954151996`.
- FCC integration also completed the official signed Claude Code CLI → FCC → loopback mock-provider flow. No real provider credentials or external provider calls were used.
- Test file blob: `43b95216205b1b09e553ed64323e9fe33d6228aa`.
- Workflow blob: `c89ba17dcae030ef126e94d8f2afb81852dbd734`.

## Security boundary and limitations

- The tests validate the existing environment-policy function; they do not prove host firewall/network isolation, credential broker correctness, provider identity/quota, or filesystem isolation outside the validated directories.
- This is not an independent security review.
- FCC upstream remains pinned to `eb92e4c07af0d6ad8881dce1cd958c3d072c27c5`, license AGPL-3.0-only; legal/release review remains open.
- No secret values were read. No live provider/API call, task dispatch, merge, deployment or production mutation occurred.
- Durable task state, lease/fencing/recovery, cancellation, UI continuity and mobile/desktop E2E remain NOT VERIFIED.

## Disposition

- Child environment policy regression suite: **VERIFIED**.
- FCC mock-provider executor integration: **VERIFIED** on the exact code/workflow commit above.
- Independent security review: **NOT RUN**.
- Contour A: **BLOCKED / NOT ACCEPTED**.
- Contour B: **BLOCKED**.

## Next

Obtain independent security review of PR #255, resolve the canonical documentation recovery PR #254 through owner review, then continue the durable task-state and runner lifecycle qualification in Issue #172. Keep dispatch disabled until all trust, lease, recovery and governance gates pass.

Canonical MediaHub map (separate project): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
