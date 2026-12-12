# Pass 311 checkpoint — GitHub governance and recovery reconciliation

- Date: 2026-12-12 (Europe/Vilnius).
- Cloud Pool canonical `Основной`: `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`.
- Recovery PR #254: OPEN / DRAFT / UNMERGED; head `78b1ea9a2c92e92c7869d84f1d84fd7bf943173b`; 3 documentation files; 0 additions / 121 deletions; docs CI NOT RUN; 0 formal reviews and 0 inline threads.
- PR #254 restores Context Window to pre-incident blob `d8580c147ef3ed25e2fa3aa42c5706bfe3d83a01` and removes the Pass 310 report/checkpoint. Canonical recovery is NOT COMPLETE until normal integration.
- PR #249: OPEN / DRAFT / UNMERGED; pre-refresh head `e9dc3905e574fa9026102c2b5da94fda41732916`; base `c0ab6a2e610901e3f070c59e895897416416c9a1`; mergeable=false; compare against current canonical = diverged, 30 ahead / 6 behind; exact-head CI NOT RUN.
- Pass 311 report and this checkpoint are published only on explicit working branch `docs/pass298-current-base-integration-audit-2026-12-11`; not canonical.
- Cloud ruleset #26550182 active: PR required; approval count 0; thread resolution required; no bypass actors; `can_bypass=never`.
- MediaHub PR #760 exact HEAD `428467356d4537fd6b8ec16d6cf833720049a59b`: seven exact-head CI workflows SUCCESS (run IDs in report); PR OPEN / DRAFT, 0 reviews. Agent 4 live run NOT RUN; secret/account/quota metadata NOT VERIFIED.
- Controller no-launch probes succeeded with dispatch jobs SKIPPED. Issue #301 remains OPEN; documentary queue is not an executable scheduler and does not authorize dispatch/provider/merge/deployment.
- No secret values read; no dispatch, provider call, deployment, merge or production mutation.
- Status: Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- Next: owner review of PR #254; after integration, reconcile PR #249; independent security review of PR #760 before any canary.
- Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## Agent 4 immutable-target follow-up

- MediaHub PR #760 current exact head: `a79ee08973e4dba612e826cc0831427ce16e4fb2`, base `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`, OPEN / DRAFT / UNMERGED.
- Fixed missing provenance gate: unique output branch created from signed `target_sha`; model-facing MCP branch-create tool removed; validator requires output commit's only parent to equal signed target SHA and validates branch-ref/commit SHA consistency.
- Pass 311 blobs: workflow `44c68d427670ea684d25845842dda48bfb6eb70f`; validator `f4e5278c257f15c183df755823435da8f298e60c`; tests `87fbedbb38f18a6b2e490f2dfd43af9e159a398d`.
- Seven exact-head CI workflows SUCCESS: `48948456062`, `48948456043`, `48948456055`, `48948456070`, `48948456071`, `48948456081`, `48948456105`. Workflow contract actionlint and 62 tests across seven suites SUCCESS. Probe dispatch/admission jobs SKIPPED.
- Formal reviews=0; independent security review NOT RUN; Agent 4 dispatch NOT RUN; secret/account/quota qualification NOT VERIFIED.
- No secrets read, provider calls, merge or deployment. Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
