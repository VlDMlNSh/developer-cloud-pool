# PASS357 — Cloud Development Pool daily audit

**Date/time:** 2026-12-13 19:31 Europe/Vilnius  
**Status:** VERIFIED (read-only audit and documentation read-back); Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.  
**Immutable target:** default branch `Основной` @ `cfd948133ed52717de0ad82404dba6a405f7961f`.  
**Working documentation branch:** `docs/pass357-daily-audit-2026-12-13`, created from that exact target. It is not canonical and is not merged.

## 1. Canonical repository state

- Repository: https://github.com/VlDMlNSh/developer-cloud-pool
- Default branch: `Основной`.
- Live Git ref: `cfd948133ed52717de0ad82404dba6a405f7961f`.
- Latest canonical commit is the squash merge for PR #277, “fix: scope AppArmor userns access for Chrome”.
- Commit signature reports verified by GitHub.
- Canonical Context Window before this pass had blob `a152cc900a59f43c5acc93db49289e1a51c38658` and still identified 2026-11-08 as its refresh date. This pass prepended a source-backed current snapshot on a separate documentation branch.

## 2. Browser / SentinelX runner qualification

### PR #276 — isolated service-user browser smoke

- PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/276
- Exact PR head: `441c22a0e209988a83deec31e49e93e228c58005`.
- Exact-head run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49122907982 — SUCCESS.
- Job `151108125260`, “Chrome lifecycle as isolated SentinelX service user”: SUCCESS.
- Steps: pinned Agent Browser + Linux dependencies; browser lifecycle under SentinelX-equivalent service identity and paths.
- Recorded evidence in PR/checkpoint: doctor 8 pass / 1 warning / 0 fail; launch 2.76s; open, snapshot, URL verification, close and cleanup PASS.
- Merge commit: `6b20143896bd7d81f215cccc8131fdcd11185101`.
- Reviews: 0.

### PR #277 — scoped AppArmor sandbox fix

- PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/277
- Exact PR head: `29ef0173ab19756929d9fb45b609e5f9438b75f5`.
- Exact-head Pool Contract Validation: run `49123428432` — SUCCESS.
- Exact-head SentinelX contract: run `49123428476` — SUCCESS.
- Post-merge validation: run `49123543866` — SUCCESS.
- Merge/default HEAD: `cfd948133ed52717de0ad82404dba6a405f7961f`.
- Change: root-owned read-only Chrome staging and AppArmor user-namespace permission scoped to that executable; Chrome internal sandbox remains active. No `--no-sandbox`.
- Reviews: 0.

### Runtime distinction

- The prior live SentinelX run `49120482984` used SHA `7cc54f21918acdfd6f21b2cccaef9ac614645340`, before PR #275's XDG correction. It cannot be used to claim that the XDG fix failed.
- PR #276's successful run is a GitHub-hosted CI integration smoke using a SentinelX-equivalent local service identity; it is not proof of actual SentinelX enrollment or remote control.
- The final live SentinelX enrollment/runtime after PR #277 is NOT RUN / NOT VERIFIED.
- PR #266's enrollment job was SKIPPED on its PR event. PR #267 separated manual enrollment into a dedicated workflow. This audit did not dispatch it.

## 3. SentinelX read-only inventory

Read-only SentinelX inventory at audit time:

- Plan: Free; active-host limit 1.
- Connected hosts: 0.
- Active slots: 0; available slots: 1.
- Offline enrolled ephemeral hosts: 7.
- Disabled hosts: 3, including the Mac mini, mh-dev-01 and mh-dev-02.
- No active GitHub-hosted runner.
- SentinelX context status: inactive; no context bound.

No host commands, capability calls, enrollment, enable/disable operations or host mutations were performed.

## 4. Console and OAuth

- PR #261: Console reconstruction, OPEN/DRAFT/UNMERGED; head `e925322d0b00bf9cabfbf8a5fb44a2d15d5b6014`.
- PR #262: owner-auth foundation, OPEN/DRAFT/UNMERGED; head `07fdb8539c60e3094e6569af9bee0aebd4a4dd24`.
- PR #263: OAuth + durable session candidate, OPEN/DRAFT/UNMERGED; exact head `e24e9ae93658d337e57b78d663fcc083a94ca12f`.
- PR #263 exact PR run `49074338598`: SUCCESS; recorded Node route/policy tests 16/16 and Workers runtime / Durable Object tests 13/13. The corresponding push run `49074335075` is referenced by Issue #239 as SUCCESS.
- Reviews on PR #263: 0.
- Live OAuth, real Turnstile, live Cloudflare ingress topology, hosted Durable Object persistence, browser/device end-to-end, deployment and full automated security qualification artifact remain NOT VERIFIED / NOT RUN.

Issue #239 remains OPEN. It records the current automated qualification policy and PR #263 evidence. Automated tests are positive implementation evidence but do not by themselves prove live deployment, production persistence or independent acceptance.

## 5. Governance and reviews

Live ruleset #26550182:
- Enforcement: active.
- Selector: `refs/heads/Основной`.
- Pull request required.
- Deletion and non-fast-forward restricted.
- Review-thread resolution required.
- Required approving reviews: 0.
- Bypass actors: none; current-user bypass: never.

PR #276 and #277 had zero reviews and zero review threads. The ruleset therefore allows merges without an approving review. This is a material mismatch with the requested independent acceptance standard; do not treat these merges or successful CI as independent review.

Classic branch-protection endpoint: NOT VERIFIED in this pass (prior Pass356 recorded 403).

## 6. Required historical PRs and read adapter

- PR #24: OPEN/DRAFT/UNMERGED; head `7d3a34a1956c6a793f0bcc05ffaaf76c65c416e3`; 62 ahead / 214 behind canonical; two exact-head runs SUCCESS; reviews 0.
- PR #25: OPEN/DRAFT/UNMERGED; head `8f0c0c57cf24d476a27d456e80ffd1d8ced7ab85`; 29 ahead / 214 behind canonical; two exact-head runs SUCCESS; reviews 0.
- PR #30: OPEN/DRAFT/UNMERGED; head `ad9f9ac598a2414b5209b6923094b16be64630ae`; 7 ahead / 1 behind its prototype base; no exact-head run returned (NOT VERIFIED); reviews 0.
- PR #31: OPEN/DRAFT/UNMERGED; head `5470fccbc4a5fe80a750f402d70d703757fc4c1d`; 9 ahead / 2 behind its prototype base; one exact-head run SUCCESS; reviews 0.
- Adapter path-segments branch `fix/github-read-adapter-path-segments-2026-11-06`: head `dee17350864cb49e8c5dd41cf61859d77d3affca`; 38 ahead / 214 behind canonical; diverged; no exact-head PR workflow run returned. NOT VERIFIED and not current-base qualified.

Issues #1, #22 and #26 remain OPEN. Issue #22's stored body is historical and does not prove a live authenticated console. Issue #26's stored inventory does not prove current secret presence, account separation, provider quota or route health. Issue #239 remains OPEN.

## 7. Work performed in this pass

- Read canonical Context Window and latest available Pass356 report/checkpoint from the current documentation lineage.
- Read live repository metadata and default Git ref.
- Reconciled PRs #266–#277, exact-head CI/job steps for #276/#277, and reviews for #276/#277.
- Read ruleset #26550182.
- Read Issues #1, #5, #22, #26 and #239.
- Checked PRs #24/#25/#30/#31 and the adapter path-segments branch.
- Read SentinelX host inventory and context status only.
- Created a documentation branch from immutable canonical SHA `cfd948133ed52717de0ad82404dba6a405f7961f`.
- Updated Context Window and added this report plus a checkpoint. No source/runtime changes.

## 8. Safety / metrics

| Item | Result |
|---|---|
| Source/runtime changes | 0 |
| Secrets/tokens/API-key values read | 0 |
| Secrets/variables/rulesets changed | 0 |
| Workflow dispatch | NOT RUN |
| Agent / DSH / Resource Probe | NOT RUN |
| Provider/model calls | 0 |
| Deployment / production mutation | NOT RUN |
| Merge | 0 |
| Independent reviews on #276/#277/#263 | 0 |
| Documentation files updated on working branch | 3 |
| Read-back verification | VERIFIED, 3/3 files |



## Documentation PR publication — Pass357

- PR [#278](https://github.com/VlDMlNSh/developer-cloud-pool/pull/278) is OPEN / DRAFT / UNMERGED; base `Основной` @ `cfd948133ed52717de0ad82404dba6a405f7961f`; head advanced during final read-back reconciliation; final branch SHA is recorded in the audit close-out.
- Compare: 3 commits ahead, 0 behind; exactly three files changed (Context Window, dated report, checkpoint).
- Exact-head pull_request workflow runs: none returned — CI NOT VERIFIED.
- Independent reviews: 0.
- The branch is a documentation-only working branch. Do not treat it as canonical or merge without exact-head CI, required governance and independent acceptance.

## 9. Blockers and next step

1. Owner-controlled one-time enrollment and one explicit manual dispatch are required to verify actual SentinelX remote-control runtime after the final AppArmor/XDG changes. Not performed here.
2. Live OAuth/Turnstile, hosted DO persistence, real browser/mobile E2E and deployed Worker remain unverified.
3. Ruleset has zero required approvals and recent merged PRs #276/#277 had no independent review. Resolve this governance mismatch through the normal owner-approved process; do not bypass protections.
4. Historical Console PRs #24/#25 and adapter branch are severely stale relative to current canonical.
5. Provider account isolation, routing and upstream quotas remain unqualified; no provider credentials were inspected.

**Next concrete step:** after the owner has independently rotated/replaced the one-time SentinelX enrollment secret through the authorized UI, perform exactly one explicitly authorized manual runtime verification on `Основной`; otherwise remain NOT RUN. In parallel, obtain independent security/acceptance evidence for Console/OAuth and reconcile the stale read-adapter/legacy PR branches on a fresh current-base branch.

Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.
