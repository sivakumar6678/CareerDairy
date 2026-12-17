# E0 · CareerDiary before expansion

**Decision proposed for owner review** — keep the tested diary as the fallback candidate. Start with faster capture and navigation. Require a working recovery path for every new kind of stored data before enabling writes.

[Scope and product requirements](ENHANCEMENT_PRD.md) · [31-feature matrix](FEATURE_GAP_ANALYSIS.md) · [Navigation](INFORMATION_ARCHITECTURE.md) · [Data and recovery](DATA_MIGRATION_PLAN.md) · [Roadmap, risks and gates](IMPLEMENTATION_ROADMAP.md) · [Run record](../../evidence/enhancements/e0/README.md)

## Revision and lifecycle

On 15 December 2026 the clean starting checkout tracked master at 75e59a9. The [GitHub remote](https://github.com/sivakumar6678/CareerDairy) also advertised version-2 at a680565. Their trees matched. Use version-2 for detailed lifecycle ancestry. Earlier review notes about missing remotes and the Document record of af61350 describe earlier environments. The checkout now contains the previously omitted documentation. Signed-out access and eligibility still require confirmation.

| Official stage | Evidence and qualification |
|---|---|
| Understand | [Discovery](../understand/discovery.md) and [research plan](../understand/user-research.md) present. Product hypotheses remain open. No participant validation established. |
| Plan | [Requirements](../plan/prd.md), design and delivery records present. F01–F09 have working paths below. F10 remains secondary, including attachments and full graph traversal. |
| Build | Three [milestone records](../../evidence/README.md) correspond to runnable journal, intelligence and ownership features. The model has expanded beyond the original goal-as-entry proposal. |
| Test | [Stage 04 report](../test/report.md) records 33 Vitest and nine browser passes after fixes. Later suites expanded. Coverage provider and extra engines were unavailable then. |
| Review | [Register](../review/code-review.md) and regression tests cover deletion, ownership and worker update fixes. Physical installations, quota pressure and live headers remain open. |
| Document | [Stage 06 evidence](../../evidence/06-document/README.md) and linked guides present. Current rerun confirms the recorded test counts. |
| Ship and Automate | Pending. Production preview is local. No release, live verification or automation run credited. |

## Current implementation and evidence

| Core path | What works and how to verify | Limits that matter for expansion |
|---|---|---|
| F01–03 | App hash navigation, ProfilePage, EntryEditor and Timeline use JournalRepository. foundation.spec.ts and qa.spec.ts cover optional setup, rich fields, reload, offline CRUD, touch expansion and cancellation. growth.spec.ts covers leap-day capture, heatmap and note search. | Journal doubles as home. Editor state is transient. Confirmed deletion removes dependent links. Search includes private text. |
| F04–06 | RecordViews and Workspaces use growth.ts. A 90-minute learning entry yields 1.5 h in the browser test. Evidence-backed stage assignment, goal completion, skill focus and map zoom work offline. | Project counts are flagged journal rows. Goals have a separate store. The map shows up to 24 nodes. A skill with no history can appear inactive. |
| F07 | ShareView and professional-share.ts provide six editable templates, Wrapped and text, JSON, Markdown and printable HTML. ownership and QA tests cover selection and privacy. | A portfolio template is a text draft. JSON summary files lack recovery data. PDF generation has no dedicated control. |
| F08 | main.tsx and App.tsx mount React with local state and a Dexie liveQuery snapshot. VitePWA generates a prompt-based Workbox worker with navigation fallback, precache and old cache cleanup. review.spec.ts checks offline routes, deferred update and persistence. | Apply update appears on Journal with no entry overlay. Preserve this protection as other forms gain edits. Installation was not performed. |
| F09 | BackupView, BackupRepository, backup-model, restore and backup-crypto separate preview, authenticated files and atomic merge. ownership, qa and review cases exercise clean recovery, conflicts, retry and cross-tab deletion. | Only eight data stores travel. Device settings remain local. A history record cannot establish that a downloaded file remains usable. |

See [schema](../database.md), [security](../../SECURITY.md), [privacy](../../PRIVACY.md) and [requirements traceability](../test/requirements-traceability.md). Existing entries and links are authoritative. A revision counter detects stale edits but stores no previous content. Current project backup selection follows explicit adjacent links, which cannot establish membership of a future project. Wrapped compares a partial current period with a full prior one and labels that comparison. Goal completion milestones count completion history events, distinct from checklist steps.

## Baseline decision

The current Windows production-preview suite passed using installed packages. No critical product failure reproduced in these checks. A clean install and refreshed advisory result are blocked here. No inference about clean builds elsewhere, a formal accessibility audit, deployed headers or all malformed inputs follows from this run. The aggregate snapshot reads nine stores. Expanding it to include draft keystrokes, recurring occurrences and export bodies risks slowing every route. Keep new activity-specific queries scoped and measure before changing existing selectors. See [prior measurements](../../evidence/04-test/performance.json) for comparison in E7.
