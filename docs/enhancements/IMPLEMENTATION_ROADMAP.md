# Enhancement roadmap, risks and release gates

E0 was the planning checkpoint. See [E1 verification](../../evidence/enhancements/e1/README.md) for implementation and local checks. All estimates are relative solo engineering judgments. M is a bounded integration, L spans UI and persistence, XL crosses several data or security boundaries. Re-estimate after the first complete vertical slice. No delivery date is established.

Each phase inherits [per-feature acceptance tests](FEATURE_GAP_ANALYSIS.md), [schema policies](DATA_MIGRATION_PLAN.md) and the [core requirements](../plan/prd.md). Use isolated development branches from the verified candidate and fictional database copies. Preserve the original candidate and lockfile. Keep incomplete routes out of release builds. Promote only complete slices with passing tests, reviewed migrations and linked evidence. Never point an older candidate at a user's upgraded profile.

| Phase and effort | Depends on and reuses | Ordered implementation and database scope | Exit criteria and principal risk |
|---|---|---|---|
| E1 Experience · L | Current shell, Dialog, EntryEditor, profile, backup infrastructure | 23 route aliases and tokens, 24 themes, 01 shared capture. Then inventory all stores, add v3 templates and drafts for 02 with archive support | First gate is one-action capture from each route with identical defaults, 12 old routes working and dirty edits protected. Then test offline draft resume, publish-once, erasure and legacy archive round trip. Risk of lost edits on update |
| E2 Productivity · XL | E1 editor, CalendarView and date helpers | 03 tasks and subtasks, 06 conversion transaction first, then 04 bounded routines and 05 blocks. v4 planner and conversion stores | Concurrent conversion, restored retry, skipped occurrences, DST and overlap tests pass. One 45-minute recorded task yields exactly 45 minutes after retry. Risk of duplicate effort |
| E3 Management · L | E2 task identity and W workspaces | 07 extend skills, 08 last-use selector, 09 explicit project membership, 10 dated goal steps. v5 fields and joins | Upgrade populated goals and skills unchanged, reject cycles, archive project without source loss, verify inactive vs unseen. Risk of false historical associations |
| E4 Intelligence · XL | E3 associations, growth, Wrapped and map | 11 reconstructed ranges, 12 comparable windows, 13–14 review editor, 16 evaluator before 15 queue, 17 project map. v6 reviews and rule controls | Fixture cases for all ten rules, leap days, zero denominators, review idempotence, snooze and graph provenance. Risk of misleading conclusions |
| E5 Identity · L | E3 source links, E4 active selectors, ShareView | 18 document model, 19 ordered sections, 20 stories, 21 evidence claims, 22 local renderers. v7 documents | Compare approved fields to every output offline, block stale sources, verify print preview and keyboard edits. Risk of private content leakage |
| E6 Protection and usability · XL | E1–5 repositories, filters, rules, settings and restore | 26 central soft deletion first, 25 palette, 27 collections, 28 dashboard, 29 inbox, 30 imports and 31 isolated demo. v8 markers, collections, reminders and import mapping | Hidden records absent from all projections. Verify purge, erase, rollback, repeat import, demo reset, focus and offline preferences. Risk of cross-workspace writes |
| E7 Test and Review · XL | Each enabled slice and existing Vitest, Playwright, benchmark and review registers | No planned schema addition. Run clean install, audit, typecheck, full tests, production preview, migration and security review. Repeat 100, 1,000 and 10,000 record measurements | Resolve critical/high defects, log remaining risks. Compare timings on same hardware, investigate material regressions. Require backup/restore fidelity, worker update, offline CRUD, responsive widths 360/390/768/1366/1920, keyboard and assistive checks. Record blocked platforms separately |
| E8 Documentation · M | E7 verified candidate, user guide and evidence index | No schema change. Refresh traceability, data dictionary, privacy, security, commands, screenshots, demo and submission package | Verify local links, commands, claims, commits and fictional media. Obtain owner decision on remaining gates. Risk of describing deferred features as shipped |

E1 introduces portable-store and erase policies immediately. Reserve a shared active-record filter before any new selector, then implement Trash behavior in E6. Define rule inputs during E3. Reuse the same evaluation outputs in E4 and E6. Reviews and Wrapped share metric functions. Professional sharing and identity use one projection. Keep ordinary file import and authenticated recovery as distinct entry points.

## Competition priorities

| Priority | Feature IDs | Decision |
|---|---|---|
| Release-critical for enhanced experience | 01, 23 | Keep navigation and journal capture operable, including prior deep links. Core security and recovery gates always apply |
| High competition value | 02, 03, 06, 07, 09, 11, 12, 13, 15, 16, 17, 18, 21, 22, 26 | Emphasize the connection from planned activity to evidence and selective output |
| Secondary | 08, 10, 14, 19, 20, 24, 25, 29 | Add after the supporting data paths work |
| Deferrable under deadline pressure | 04, 05, 27, 28, 30, 31 | Keep approved in backlog. Use a fresh fictional browser context for demos |

If time is short, retain the original F01–09 candidate and finish E1 navigation and capture first. Add templates and drafts only with safe v3 recovery. Next choose basic day/week planning with one-time conversion and use existing Growth, Skills and Share to finish the demo. Omit all unfinished slices including their migrations. Run E7 and E8 for the actual subset. If those gates fail, fall back to the preserved candidate on a compatible database. The owner's workshop deadline, available effort and willingness to reduce scope remain open. Reserve time for official Ship and Automate and avoid claiming either early.

## Risk register

| Risk and priority | Trigger and control | Required evidence before promotion |
|---|---|---|
| R1 Critical · loss during upgrade or erase | New stores omitted from inventory, stale tab writes or quota failure. Gate writes on epoch and complete transaction scope | Compare pre/post fixture graph, simulate late failure and multi-tab erase |
| R2 Critical · disclosure | Hidden record in output, reminder or demo. Central allowlist, active selector and repository isolation | Canary private fields absent in downloads, requests and demo. Revoke stale previews |
| R3 High · unrecoverable archive | Payload grows past limits or schema reader lags writer | Test at limit, over limit and old versions. Block incompatible writes until recovery exists |
| R4 High · misleading metrics | Recurring tasks, duplicate conversions, changed history or mismatched ranges | Fixed-clock fixtures, hand-calculated totals and source drill-down |
| R5 High · release provenance | Registry blocked, review advisories stale, split commit histories, unverified eligibility | Repeat connected install and audit, verify public candidate ancestry and workshop date. Stage 05 recorded four moderate build-chain findings |
| R6 High · import corruption | Ambiguous date, duplicate key or invalid parent | Explicit mapping, conflict preview and rollback tests before enabling import |
| R7 Medium · device performance | Large snapshots and graph fan-out on every edit | Profile scoped Dexie subscriptions, bounded lists and map. Compare against prior timings with identical fixtures |
| R8 Medium · accessibility and delivery | Dense mobile controls, low contrast, closed-app reminder expectations | Keyboard and physical-device walkthrough, reduced motion, contrast and reopen checks |

The implementer records test commands, failures, fixes, commit and observable Codex settings at each gate. Owner acceptance is separate from automated verification. Live HTTPS, deployed headers and real install checks remain Ship work.
