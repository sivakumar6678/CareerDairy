# Navigation and interactions

Use a responsive app shell with Timeline, Insights, Skills and More on narrow screens. More exposes Map, Profile, Share and Data & privacy. On desktop expose the same destinations directly. Quick Add is persistent and available by keyboard. Use static-host-friendly hash routes with app-local identifiers only. Search text and diary content stay out of routes.

| Page | Requirements |
| --- | --- |
| Setup and Profile | Explain local storage, offline readiness and the value of a backup. Profile setup is skippable. Show unsupported/storage failure states with recovery options |
| Timeline and Calendar | Tabs preserve filter context. Timeline groups by date and paginates. Calendar uses stable date-only values, indicates counts, and offers selected-day entries plus a list alternative |
| Entry editor and detail | Default date to today. Entry requires category and title. Expand optional sections for facts, private reflection, skills and evidence. Add explicit relationships on detail. Confirm delete and show impact on links. Preserve unsaved form text in memory on save failure, and warn on navigation or app update |
| Insights | Month picker, totals, hours, heatmap, summary counts and textual equivalents. Separate empty data from zero logged time. Source-linked drill-downs reuse timeline filters |
| Skills and skill detail | Search skill list and inspect dated learning/application milestones with source and evidence labels. Edit assignment at the entry and link back to it |
| Career Map | Start from a selected entry or skill. Show a bounded, labelled neighborhood and an equivalent text view. Selecting a node changes focus or opens its source |
| Share | Pick use case and entries, select fields, review final draft, then copy or download. Clear stale selections and require fresh review if edited/deleted source data changes during composition |
| Data & privacy | Explain live storage and backups separately. Display last successful backup export on this installation if recorded, storage persistence status where supported, and separate paths for backup, restore and selective export. Show restore counts, conflicts and errors before write |

## End-to-end journeys

1. A new user opens the static site, skips profile, creates a project with a skill tag and closes the app. After offline readiness, the PWA reopens without a connection and shows the saved entry.
2. A user logs a learning session with minutes, opens its date in Calendar, and navigates from monthly activity to the source. They inspect how the same skill appears in subsequent project work.
3. A user opens a skill-centered map, follows an explicit project relationship, selects two facts for a resume, and previews the exact Markdown or text before copying. Private reflection is still visible only in the journal.
4. A user downloads a protected backup, opens the app in a fresh browser profile, previews a restore, confirms and checks that profile, entries and links are recovered. Reimporting the same file reports duplicates without creating new records.

Use plain-text fields, labelled actions and explicit save, delete, export and restore states. On storage failure offer retry and, where the database remains readable, encrypted backup. Avoid collection of usage metrics. Usability timing uses a consented facilitator or fictional fixture outside the app.
