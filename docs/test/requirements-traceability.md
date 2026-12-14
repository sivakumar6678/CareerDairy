# Requirements traceability and release acceptance

Scope follows the approved [PRD](../plan/prd.md) and [delivery gates](../plan/delivery.md). A status applies to the whole requirement, including environment-specific gates. Passing Chromium cases do not establish Firefox, WebKit or production-host behavior.

| ID | Implementation | Validation | Status |
| --- | --- | --- | --- |
| F01 | App onboarding, ProfilePage, JournalRepository | Skip and first-use Playwright scenarios, profile create/edit and persistence, unit storage checks | Passed |
| F02 | EntryEditor, Timeline, journal validation and repository | Foundation CRUD across offline reopen, touch timeline expansion, custom category persistence, duration/date/tag validation, cancellation, exact surviving data | Passed |
| F03 | Timeline and RecordViews calendar/search/filter | Leap-day date selection, local category/skill/range combinations, search matching, pagination, record navigation | Passed |
| F04 | growth domain, GrowthView, CalendarView and WrappedView | Known fixture totals, learning-only time, streaks, year/week/month bounds, heatmap, period comparisons and empty analytics | Passed |
| F05 | SkillsView and skill association transactions | Declare progression, link qualifying evidence, reject missing evidence, verify source records and preserved links | Passed |
| F06 | careerMap and MapView | Explicit link direction, bounded neighborhoods, empty map, text-source alternatives, connected records and zoom | Passed |
| F07 | ShareView and professional-share | Deterministic templates, selection and stale-preview handling, clipboard denial, exact downloaded bytes, private omission, HTML escaping and unsafe evidence rejection | Passed |
| F08 | PWA adapter, Workbox build, static manifest | Production precache, offline readiness, reopen, edits and backup/restore under offline Chrome. Real installed-app/device behavior remains pending | Partially verified |
| F09 | BackupView, Web Crypto, backup model, restore planner and BackupRepository | Offline clean restore, existing-workspace keep/replace and repeated import, password/tampering/format/size checks, stale preview and rollback, guarded selective scope | Passed |
| F10 | Bounded map, analytics and basic Wrapped delivered | Optional advanced graph/analytics, extended Wrapped and certificate attachments remain outside the release acceptance gate | Deferred by approved scope |
| N01 | Local IndexedDB, offline asset caching, scoped export and static headers | Request inspection saw no diary bodies, credential values or external requests in examined scenarios; locally applied host policy and inert HTML checks passed. Live policy inspection and dependency advisory coverage remain pending | Partially verified |
| N02 | Dexie v2, validated recovery, same-transaction merge, stale guards and wipe | Legacy migration, simulated late-write rollback, before/after comparisons and stable identity. Physical quota exhaustion, an actual interrupted process and multi-tab upgrade recovery were not demonstrated | Partially verified |
| N03 | Native inputs/dialogs, keyboard calendar, graph alternative, responsive shell | 360/390/768/1366/1920 px; touch-emulated pagination, focus restoration, reduced-motion and contrast spot checks. Full screen-reader and accessibility audit remains pending | Partially verified |
| N04 | Bounded timeline and on-device queries | Five-run warm load and search samples with 2,000 entries; labeled scale runs for 100/1,000/10,000. The host is a Windows test machine and does not certify a representative mid-range phone | Partially verified |
| N05 | Vite PWA and Vercel static policy | Local production Chrome valid; dedicated live HTTPS host, Android/iOS install, Firefox and WebKit unavailable or outside Stage 04 deployment authority | Blocked |
| N06 | Strict TS, repository modules and locked npm packages | Type checking, lock consistency check, independent unit/browser commands and production artifact verified. No lint/format command was configured | Passed |

Additional Milestone 3 checks passed for goal and Wrapped export sources, reminder settings, estimates UI, typed deletion and cancellation. Application-level encryption of live IndexedDB, accounts, sync, telemetry and runtime AI are outside the approved scope.
