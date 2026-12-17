# Feature gap analysis and behavioral acceptance criteria

Status describes the requested enhancement at 75e59a9. **Improve** means the core behavior exists and needs refinement. **Partial** means a material part is missing. **Missing** means no usable feature, even when a related primitive exists. Five improve, thirteen partial and thirteen missing. Zero fully verified against the expanded scope, unverified-only, broken/blocked or deferred. Deadline priority is independent of implementation status.

Each row identifies the phase, relative complexity (S local change, M several components, L persistence or cross-module behavior, XL integrity-sensitive subsystem) and proposed priority (C release-critical for the enhanced candidate, H high competition value, S secondary, D deadline fallback). The last column defines future tests, not current results.

## Source key

Paths relative to src. Each key identifies a component and its supporting logic.

- J — app/App.tsx Timeline and overlays, features/journal/EntryEditor.tsx, domain/journal.ts defaults and validation, data/journal-db.ts writes.
- A — features/growth/RecordViews.tsx CalendarView, SearchView, GrowthView, Bars and RecordList with domain/growth.ts date, filter and metric functions.
- W — features/growth/Workspaces.tsx SkillsView, SkillAssociation, GoalsView, GoalForm, MapView and LinkEditor with growth.ts progress and careerMap and journal-db.ts joins.
- S — features/ownership/ShareView.tsx and WrappedView, domain/professional-share.ts templates and serialization, platform/local-export.ts downloads.
- P — features/profile/ProfilePage.tsx and JournalRepository.saveProfile.
- B — features/ownership/BackupView.tsx and PrivacyView.tsx, data/backup-repository.ts, domain/backup-model.ts and restore.ts, platform/backup-crypto.ts.
- U — app/App.tsx routes and local state, ui/Dialog.tsx, ui/styles.css and platform/pwa.ts.

| ID and enhancement | Status and current limit | Reuse and prerequisite | Proposed interface and storage | Privacy or integrity gate and test |
|---|---|---|---|---|
| 01 Quick Capture | Improve. Title and defaults work from Journal or Calendar | J U, shared overlay | Global capture, expand in place, existing entries | Offline double submit yields one entry, cancel leaves none |
| 02 Templates and drafts | Missing. Editor state dies on reload | J B, 01 | Template picker, resume tray, templates and drafts | Draft survives reload, publish once, erase all, no draft totals |
| 03 Daily and weekly planner | Missing. Calendar shows records | A J, E1 navigation | Day/week lists, tasks with parent | Reject cycles, test midnight, no activity before recording |
| 04 Routines | Missing | A, 03 | Repeat editor, exceptions and routines | Repeat offline opens produce one task per local occurrence, no background tracking |
| 05 Time blocks | Missing. Duration records actual minutes | A, 03 | Keyboard schedule, blocks | Warn on overlaps, reject invalid intervals, planned minutes never counted |
| 06 Task conversion | Missing | J B, 03 | Record outcome or link existing, conversion join | Race two tabs and retry after restore, one link and one duration |
| 07 Skill profiles | Improve. Group, declared stage and evidence exist | W A, existing joins | Detail timeline, optional intent on skills | Never promote by hours, require evidence for demonstration |
| 08 Skill inactivity | Improve. Fixed 30-day list combines unseen and idle | A W, 07 | Last recorded date, threshold preference | Distinguish never logged, exact threshold, future dates and opt-out |
| 09 Projects | Partial. Category, completion flag and adjacent links | J W B, E2 outcome model | Project detail, members and milestones | Explicit linking only, archive preserves sources, one completion count |
| 10 Goal roadmaps | Partial. Flat checklist | W, 03 and 09 | Ordered steps with dates and dependencies | Reject cycles, preserve step IDs and reopen history |
| 11 Time Machine | Partial. Dated calendar and timeline | A J, active-record selector | As-of slider and source list, derived | Backdated edits change reconstruction, erased content stays absent |
| 12 Comparisons | Partial. Wrapped and observations compare fixed periods | A S, 11 | Paired ranges, deltas, derived | Empty baseline, unequal months and leap day show labeled denominators |
| 13 Weekly review | Partial. Weekly Wrapped totals | S A, 12 | Reflect, select evidence, commit weekly review | Reopening edits one private review, no extra diary activity |
| 14 Monthly and annual reviews | Partial. Wrapped lacks saved reflection | S A, 13 | Reuse review editor with period key | Year rollover, monthly boundaries and private export exclusions |
| 15 My Next Move | Missing. Observations have no action queue | A B, 16 | Ranked cards, rule state | Every card has a reason and source, snooze survives restart |
| 16 Rule insights | Improve. observations emits fixed prose | A B, 08 and E3 | Typed rule output, controls and preferences | Deterministic order, disabled rules absent, no competency claims |
| 17 Enhanced map | Improve. Focused SVG and bounded neighbors | W, 09 | Project edges, expand omitted results, derived | Verify each edge, keyboard list parity, high-degree cap |
| 18 Passport | Missing. Local profile alone | P S, E3 sources | Opt-in identity and selection document | New passport empty, no automatic profile or private text |
| 19 Portfolio | Partial. One portfolio text template | S W, 18 | Reorder saved sections, document refs | Source edit invalidates approval, verify order in export |
| 20 Story Bank | Partial. STAR and interview prompts | S J, 18 | Saved searchable stories with editable fields | Missing result stays blank, support trace stays local |
| 21 Resume evidence | Partial. Resume bullets and chosen links | S W, 18 | Claim-to-source picker, document sections | Removed evidence blocks stale claim, no invented numbers |
| 22 PDF, HTML, Markdown | Partial. HTML and Markdown downloads, no PDF action | S, 18 | Print stylesheet and local print action, derived | Preview parity, escape markup, long pages, cancel print safely |
| 23 Redesign and motion | Partial. Professional shell and limited transitions | U A, original routes | Group navigation and tokenize styles, no store | Focus return, reduced motion, 360–1920 px and offline update checks |
| 24 Themes | Missing. Light palette only | U, 23 | System/light/dark selector in settings | Check both contrasts, reload offline, reset preferences |
| 25 Global search and palette | Partial. Local record search lacks commands | A U, E2–5 entities | Keyboard dialog, scoped selectors, derived | No sensitive query in URL, Escape returns focus, hidden records excluded |
| 26 Trash | Missing. Hard delete after confirmation | J B, all writable stores | Recovery list, deletion metadata | Restore exact joins, purge references, old backup conflict and erase |
| 27 Favorites and collections | Missing | A, 25–26 | Star toggle, named saved predicates, collections | No arbitrary query execution, deleted targets hidden |
| 28 Dashboard customization | Missing. Fixed Growth view | A U, 23 and 16 | Widget ordering and visibility in settings | Keyboard reorder, reset, hide private excerpts by default |
| 29 Notification center | Partial. Backup banner and goal observations | B A, 16 | Inbox, due reminders and read state | No lock-screen details, catch up once after closed interval |
| 30 CSV and JSON import | Missing. Authenticated recovery only | J B, 26 | Mapping wizard, imports and row identities | Quoting, invalid rows, repeat imports and forced rollback |
| 31 Fictional workspace | Missing. Fixtures only | U J B, 26 and repository injection | Explicit demo switch and reset, isolated DB | Compare real data before/after demo, block cross-workspace restore |

See [roadmap](IMPLEMENTATION_ROADMAP.md) for phase gates and [migration details](DATA_MIGRATION_PLAN.md) for archive behavior.

## Status after E1

| Status | IDs | Scope |
|---|---|---|
| Implemented and tested for E1 (4) | 01, 02, 23, 24 | Quick Capture, templates and drafts, grouped responsive design, and offline appearance preferences |
| Improve (4) | 07, 08, 16, 17 | Future skill refinement, inactivity, rule controls and map extensions |
| Partial (12) | 09, 10, 11, 12, 13, 14, 19, 20, 21, 22, 25, 29 | Existing capabilities and outstanding scope remain described in the E0 table |
| Missing (11) | 03, 04, 05, 06, 15, 18, 26, 27, 28, 30, 31 | Scheduled for later enhancement phases |

Home uses the current journal and goal data. Its reuse of rule-based observations leaves the rule controls in 16 pending. Template favorites complete the E1 template workflow. Record favorites and collections remain part of 27. The Career Passport navigation group links to the existing Share workspace. The Passport feature in 18 remains planned.
