# Experience audit and proposed sitemap

[Mobile Journal](../../evidence/enhancements/e0/390.png) · [Desktop Growth](../../evidence/enhancements/e0/1366.png)

The current hash router lists 12 destinations. At 390 px the three-column navigation alone measured 190 px high, before the offline indicator and heading. At 1366 px the sidebar navigation measured 583 px high. Neither capture overflowed horizontally. Retain the recognizable warm paper, forest ink, display headings, system body type and journal-first writing surface. Desktop labels are easy to scan, but four rows of compact mobile links compete with capture. The welcome panel and empty journal repeat introductory guidance. Growth exposes many metrics at once. Place recent records and one next action above detailed charts.

Counted from controls, excluding typing and scrolling, a new entry takes New entry → Save after title input. From Growth add a Journal navigation action. Editing takes open → Edit → Save. Deletion takes open → Delete → confirm. Additional evidence requires expanding details and adding a row. Keep the short default form, confirmation dialogs, native controls, retry and loading states. Consolidate feedback and empty states with one relevant action. Preserve form content on write failure and focus the invalid field. Indicate draft persistence only after a successful transaction.

## Navigation proposal

| Desktop destination | Contextual tabs or nested sections |
|---|---|
| Home | Today, resume draft, recent entries, Next Move, offline and recovery status |
| My Diary | Journal, templates, drafts, favorites and collections. Quick Capture is a global action |
| Planner | Day, week, routines, blocks and task detail |
| Career | Journey with timeline, calendar, heatmap and Time Machine. Sibling tabs for Skills, Projects and Goals with roadmaps |
| Intelligence | Growth, comparisons, reviews, Wrapped, recommendations and map |
| Career Passport | Profile selections, portfolio, Story Bank, resume and export preview |
| Settings and Data | Local profile, appearance, dashboard, reminders, imports, backup, restore, Trash, privacy and isolated demo |

Keep all ten logical modules reachable through seven sidebar groups. Mobile bottom navigation uses Home, Diary, Capture, Planner and More. More opens the remaining groups in a labeled sheet with focus return. Keep Search and inbox in the header. Preserve existing hash aliases, browser Back and keyboard deep navigation. Keep titles, queries, private IDs and text outside URLs. Make hidden routes discoverable only when implemented. Preserve offline readiness and guard updates during all dirty forms.

## Interaction system

Use semantic surface, text, muted, border, accent, focus, warning and danger tokens. Start light with #f7f5ef paper and #203c31 ink, dark with #15221d surface and #eef5ed text. Check all actual states for 4.5:1 body text and 3:1 large text and controls. Use 16 px body, 1.5 line height, 4/8/12/16/24/32 px spacing, 44 px target controls and a readable writing column. Replace repeated color literals incrementally. Keep Bars labels, map text equivalents, calendar arrow navigation and visible focus. Pair intensity with counts, support zoom and avoid hover-only actions. Use 120–180 ms opacity or position feedback, no looping motion and immediate transitions under reduced motion. Test keyboard, touch, dark charts, dialog scroll containment, 200% zoom and screen-reader announcements. Current automated spot checks offer limited assurance.

## Walkthrough gates

1. From any workspace open Capture in one action, type a title and save. Expand for evidence without losing input. Reload offline and resume a separate draft.
2. Schedule a task, complete it and record or link an outcome. Follow it to the timeline, skill and project. Edit actual minutes and confirm one update.
3. Review last week, inspect a source via the map, snooze a prompt and create one follow-up. Reopen without duplicate actions.
4. Select an achievement, edit a STAR story, preview and export only approved text. Return to a supporting source locally.
5. Back up, trash a record, restore it and reopen offline. Import a mapped file twice and verify stable counts. Reset the fictional workspace without touching personal data.
