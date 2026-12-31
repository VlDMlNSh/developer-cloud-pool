# PASS406 — immutable Development Task Contract validator

**Date:** 2026-12-31  
**Status:** implementation SUCCEEDED in isolated draft PR; final hardened HEAD exact-head D1 CI VERIFIED on run 52936855830 (13/13 test files, 190/190 tests); runtime dispatch NOT RUN; Contour A NOT ACCEPTED.

## Target and scope

- Canonical Cloud Pool default branch: Основной @ a831f4a76c66ef12474f8ab4a7ea899d751de4fd.
- Parent security stack: PR #290 @ 6efcc3b45a74d8afeb7720f3526b246e26f10999.
- PASS406 PR: #291, base PR #290, branch security/pass406-task-contract-validator-2026-12-31.
- Final current source HEAD: bc2c97f7bc3bde38cf1eadb3ededdf895e22327a.
- Documentation branch baseline: docs/pass372-current-runtime-and-persistent-host-audit-2026-12-27 @ 39b6933d9ef2c8d21de192b4e21eb007b67cc207.

## Role/fan-out reconciliation

Added owner-direction updates to Issues #94 and #96 on 2026-12-31:
- Five registered profiles: Gemini CLI RESEARCH, Claude Code IMPLEMENTATION, Aider conditional PATCHES, OpenHands TESTING, Goose AUDIT.
- One Dispatcher owns admission, contracts, scheduling, durable state, leases/fencing, quotas, reconciliation and gates.
- One implementation owner per task; isolated writable branch/worktree; no shared writable checkout.
- Aider requires a separate explicit patch-task and does not automatically follow Claude.
- OpenHands reports tests/findings without writing tracked source; Goose is a read-only independent auditor, not the global dispatcher.
- Five profiles do not mean five mandatory child dispatches per /next. Per-run fan-out is explicit in the Task Contract and owner-approved.
- Existing source-event, durable admission, idempotency, lease/fencing/recovery, identity/quota, least-privilege, no-secret, exact-head CI and independent-review requirements remain unchanged. Dispatch remains fail-closed.

## Implementation

PR #291 adds:
- proofs/d1-ledger/src/task-contract.mjs — pure strict validator for schema version 1.
- proofs/d1-ledger/test/task-contract.test.ts — adversarial Vitest cases.
- proofs/d1-ledger/package.json — node --check includes the new validator.
- proofs/d1-ledger/README.md — describes scope and no-dispatch limitations.

The validator enforces the exact Cloud Pool repository identity, owner Issue #96 event fields as supplied contract data, lowercase immutable SHA syntax, bounded scope and safe relative path patterns, five fixed tool-to-role mappings, Claude as sole primary implementation owner, one active source writer, Aider disabled unless a separate patch-task is explicitly approved, mandatory QA/security/provenance checks, disabled merge/deploy/secret-admin/permission-change/sibling-dispatch/production mutation, unique evidence paths, strict unknown-field rejection and bounded budgets.

Unknown top-level and role-level fields are rejected, including credential/token fields. The Task Contract stores no secret values or credential contents. The Aider approval flag is structural only: trusted controller code must independently authenticate the owner approval.

This is a pure structural/policy validator. It does NOT authenticate GitHub event provenance, resolve a trusted target ref, acquire a durable lease, verify account/quota ownership, inspect secrets, dispatch workers, invoke providers or authorize execution.

## Verification and CI evidence

1. Initial exact-head run 52936492227 on SHA a0e88d518a0b7e48481b9d4b62a9a7cb0d101c96 FAILED in the new Aider test because the test fixture helper shallow-replaced a role object when applying partial overrides. The failure was isolated to test setup; no production runtime code was involved.
2. Corrected the fixture builder to deep-merge partial role overrides. Exact-head D1 run 52936653373 on SHA 1acf12ae591843ddfa4bf7520dbfc7a90b64454c completed SUCCESS:
   - 13/13 test files passed.
   - 189/189 tests passed, including 21 Task Contract tests.
   - npm run check passed, including Node syntax check for task-contract.mjs.
   - pinned zizmor v1.33.1 completed with no findings on the D1 workflow.
   - deterministic Pages staging-package validation passed.
   - preview artifact build/upload steps were SKIPPED on push; no deployment.
3. Added final hardening after that successful candidate: exact Cloud Pool repository pin and an adversarial test for a single raw backslash path pattern.
4. Final current HEAD bc2c97f7bc3bde38cf1eadb3ededdf895e22327a was tested by exact-head D1 run 52936855830 and completed SUCCESS. The job reports 13/13 test files and 190/190 tests passed, including 22 Task Contract tests; npm run check passed; pinned zizmor v1.33.1 reported no findings; deterministic Pages staging-package validation passed. Push-only artifact build/upload steps were SKIPPED. Exact-head D1 CI is VERIFIED for the final SHA.
5. The final D1 workflow is driven by the existing security/pass* push filter. Pool Contract Validation is not triggered by this proofs/d1-ledger-only diff; no result is claimed for that workflow.

## Governance and current refs

- PR #291: OPEN/DRAFT/UNMERGED; head bc2c97f7bc3bde38cf1eadb3ededdf895e22327a; base 6efcc3b45a74d8afeb7720f3526b246e26f10999 (PR #290); formal reviews 0.
- PR #288: OPEN/DRAFT/UNMERGED, head bf966bfeb4598bc0f8d23e38560489e0f3c110f4.
- PR #289: OPEN/DRAFT/UNMERGED, head 12e2cbee5326ad910d468e96c214193f520184e1.
- PR #290: OPEN/DRAFT/UNMERGED, head 6efcc3b45a74d8afeb7720f3526b246e26f10999.
- PR #283 docs: OPEN/DRAFT/UNMERGED; refreshed by this report/checkpoint/Context Window commit.
- Issues #94 and #96 remain OPEN; role/fan-out addenda re-read after update.
- Ruleset #26550182 remains ACTIVE on refs/heads/Основной; PR required, deletion/non-fast-forward prohibited, review-thread resolution required, approvals configured 0, no bypass actors, current-user bypass never.
- Issue #96 remains fail-closed. Current next-event-controller is read-only attestation only; pool-supervisor is retired/heartbeat-only; Gemini batch dispatch workflow remains NOT FOUND on canonical Cloud Pool.

## Security and external blockers

- Cloudflare identity remains user:9ca093e37f1ded64fa12e38f61b9cf8e. Account inventory exposes only c3bdc38d5b8dd4a3525add3674f4536a; existing Pages owner account 236595d3-f486-4aff-b485-f1c06dad2ea2 remains unavailable.
- Gemini/Claude/Aider/OpenHands/Goose runtimes are not deployed or qualified by this pass. Server 3 identity/capability evidence and provider quota/account attestations remain NOT VERIFIED.
- No secrets or secret values read. No provider calls, agent dispatch, hosted D1 writes, Cloudflare mutations, preview deployment, production mutation or PR merge.

## Metrics

- Actual elapsed time: not instrumented.
- New dependencies: 0. Migrations: 0. Workflow permission changes: 0.
- New validator/test/doc scope: 4 files changed in PR #291; 596 additions and 1 deletion per current GitHub PR metadata.
- Test evidence: final SHA bc2c97f7bc3bde38cf1eadb3ededdf895e22327a VERIFIED by run 52936855830: 13/13 files, 190/190 tests, npm run check, pinned zizmor and staging-package validation SUCCESS.
- Defects discovered: 1 test-fixture merge defect, fixed; final repository/path hardening added after successful prior candidate.
- Critical path: final exact-head CI; formal review/normal stack integration; end-to-end admission/lease/fencing/recovery and executor qualification; restore Cloudflare owner-account connection; UI/state/quota/audit acceptance.

## Next bounded step

Keep PR #291 DRAFT/UNMERGED pending independent review; inspect the immutable Task Contract seal/digest boundary and add adversarial canonicalization tests without wiring dispatch. Do not enable dispatch. Contour B remains BLOCKED.

Related:
- PR #291: https://github.com/VlDMlNSh/developer-cloud-pool/pull/291
- Issue #94: https://github.com/VlDMlNSh/developer-cloud-pool/issues/94
- Issue #96: https://github.com/VlDMlNSh/developer-cloud-pool/issues/96
- PASS405 orchestration spec: https://github.com/VlDMlNSh/developer-cloud-pool/blob/docs/pass372-current-runtime-and-persistent-host-audit-2026-12-27/docs/architecture/AGENT-ORCHESTRATION-CONTRACT-V1.md
- MediaHub canonical map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
