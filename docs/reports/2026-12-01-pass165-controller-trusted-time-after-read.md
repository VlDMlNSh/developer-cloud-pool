# Pass 165 — sample backend trusted time after attestation retrieval

Date: 2026-12-01
Status: IMPLEMENTED / SOURCE READ-BACK VERIFIED / EXACT-HEAD PR CI VERIFIED / NOT QUALIFIED

## Frozen target and scope
- Target branch: `integration/pass155-161-verifier-controller-2026-12-01`
- Immutable pre-change target SHA: `ed00994ed81bcfa9ac2c28d6bbe7d8d4dfaace01`
- PR: [#218](https://github.com/VlDMlNSh/developer-cloud-pool/pull/218), OPEN / DRAFT / UNMERGED.
- Scope limited to:
  - `scripts/controller-backend-admission.mjs`
  - `scripts/controller-backend-admission.test.mjs`
- No schema, migration, workflow trigger, keyring, route, runtime adapter, or production setting was changed.

## Finding
The controller composer sampled its trusted clock before awaiting `fetchBackendAttestation`. A slow remote source could consume enough time for a key or attestation to approach or cross `notAfter` / `validUntil`, while signature and freshness checks still used the older sample. Pass 161 had already established the per-invocation verifier callback contract; this composer needed to take the sample after the external lookup.

## Reuse First
- Reused the existing Node.js built-in `node:crypto` Ed25519 verifier, canonical attestation format, policy evaluator, and native `node:test`.
- New packages: 0.
- No new provider, framework, or dependency was justified for this narrow trust-boundary correction.

## Change
- Request validation and controller-owned adapter presence checks still run first.
- Fetch the backend attestation using only the requested backend identity.
- Missing or failed source reads fail closed and do not read the clock.
- Sample trusted time once only after the external attestation read completes.
- Validate the sample and pass this same value to the policy evaluator / invocation-time signature verifier.
- Preserve immutable read-only output with `dispatch=false` and `executionAuthorized=false`.

Regression coverage verifies call order, clock advancement while the source read is pending, one post-fetch time sample, source-error short-circuit, invalid/unavailable time denial, task-supplied attestation rejection, and malformed-request short-circuit. The controller admission test suite remains 6 tests.

## Source evidence
- Source path blob: `87a001c6f6b4528af0e516b677ae8f1101870f4a`.
- Source update commit: `e497606edc4895789338428b38582d63397e03f4`.
- Test path blob: `96062fb024b73ea08ad8737e899c919b55f3ca20`.
- Test update commit / PR head at verification: `bbceb59543f40ab82f0412a3fa503fd7759828d9`.
- Both files were fetched again from the working branch and content/read-back matched the intended implementation. The PR contains 14 commits, 28 changed files at this head; compare against its declared base `78d9c64ef515e5e36520578028014414daa54fb4` reports 14 ahead / 0 behind.

## Exact-head CI — VERIFIED
Both PR-triggered workflow runs report `head_sha=bbceb59543f40ab82f0412a3fa503fd7759828d9` and completed successfully:
- [Pool Contract Validation](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46701568703), job `142836226860`: SUCCESS.
  - Controller backend admission: 6/6.
  - Owner next label resolver: 9/9.
  - Four-agent wave contract: 10/10.
  - Backend policy: 10/10.
  - Ed25519 verifier: 8/8.
  - Owner/controller contract group: 42/42.
  - Synthetic executor: 7/7.
  - Container smoke tests: 5/5.
  - Additional capability-probe and pool-validator groups: 3/3 and 5/5.
  - YAML: 7/7 parsed; worker import graph PASS; `POOL_CONTRACT_VALIDATION=PASS`.
  - Docker sandbox boundary smoke PASS: UID 65532, loopback-only networking, no default route, egress denied, read-only rootfs and bounded tmpfs/resources.
- [Isolated D1 Ledger Proof](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46701568957), job `142836225735`: SUCCESS; 9/9 files, 145/145 tests, including lease fencing 25/25.
- Local tests were NOT RUN separately; the tests above ran in GitHub-hosted CI on the PR event for the exact head.

## Security / governance limits
- Zizmor v1.33.1 completed in advisory mode and reported 7 findings: 5 suppressed, 1 LOW, 1 HIGH `dangerous-triggers` on the existing owner `issue_comment` controller. It is invoked with `--no-exit-codes`; therefore CI success is not a clean security verdict. HIGH remains an activation blocker.
- PR #218 has no formal review submissions (0) and remains draft/unmerged.
- PR #218 is stacked on PR #188 at `78d9c64ef515e5e36520578028014414daa54fb4`; PR #188 itself remains draft/unmerged and has an old default-branch base. This does not satisfy Issue #140's current-default reconciliation requirement.
- Production attestor keyring remains empty. Production adapters, real trusted clock/source identity, hosted D1, authenticated executor mapping and runtime qualification remain NOT VERIFIED.
- Effective active ruleset #26550182 applies to `refs/heads/Основной`, mandates PR and review-thread resolution, but requires 0 approvals and no explicit required status contexts. Branch-protection endpoint returned 403; additional protection configuration is NOT VERIFIED.
- Gemini dispatch remains NOT RUN: MediaHub main is still `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`; PR #760 adds Agent 4 but is draft/unmerged. No secret values were read, no key/account/quota identities verified, and no provider calls made.

## Explicit non-actions
No secrets/private keys read or provisioned; no provider/model calls; no GitHub child dispatch; no executor launch; no hosted D1 writes; no deployment; no merge; no production mutation; no paid resources. Actual engineering time: NOT MEASURED.

## Disposition
- Pass 165 source/test correction: SUCCEEDED.
- Source read-back: VERIFIED.
- Exact-head PR CI: VERIFIED.
- Production/backend qualification: NOT QUALIFIED / NOT VERIFIED.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: DEFERRED.

## Next bounded step
Reconcile the open PR #188/#218 stacked integration onto the current default SHA under [Issue #140](https://github.com/VlDMlNSh/developer-cloud-pool/issues/140), without wholesale stack import; in parallel, remediate or obtain an approved independent disposition for the HIGH Zizmor `dangerous-triggers` finding. Keep the production trust root empty and dispatch disabled until those gates close.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
