# Approved enhancement scope and product requirements

The owner's [31 numbered enhancements](FEATURE_GAP_ANALYSIS.md) extend the [core PRD](../plan/prd.md). All are approved scope. Sequencing, thresholds, retention and storage designs here are proposals. E0 authorizes audit and planning only.

**Plan → Do → Record → Understand → Improve → Showcase.** A student plans a workshop, records the actual contribution, attaches evidence to a skill, reviews the week and selects one supported statement for an interview. A graduate can begin directly with a diary entry. Early-career professionals can reuse the same flow with project and goal context. Validate capture friction, review frequency and willingness to save drafts with consented fictional walkthroughs. No adoption figures are assumed.

Retain React, TypeScript, Vite, Dexie and static offline assets. No mandatory accounts, telemetry, paid runtime, remote diary storage, AI processing or synchronization. Live IndexedDB remains unencrypted by CareerDiary. Preserve encrypted archives, offline functionality, explicit sharing and erasure. Focus timing and revision history are excluded. Measure success with [behavioral tests](FEATURE_GAP_ANALYSIS.md) and owner walkthroughs without tracking production users.

## One intelligence service

Extract pure selectors behind observations and backupDue. Feed active records, local today, settings and an injected clock to a single evaluator shared by Home, Growth, reviews and notifications. Emit rule ID, subject, source IDs, period, observed fact, threshold, explanation, action and next evaluation time. Use a stable key per rule, subject and triggering event. Sort overdue first, then due date and stable ID. Show three on Home and all in the inbox. Never mutate records on evaluation.

| Rule | Proposed trigger and explanation | Action |
|---|---|---|
| Skill inactivity | Last linked activity at least 30 calendar days ago. Show last date. Never-linked skills get a separate empty state | Inspect skill history |
| Goal due | Open goal due today through day 14. Show date and open steps | Open roadmap |
| Overdue task | Incomplete task due before today. Show days late | Reschedule or complete |
| Missing outcome | Completed task without a conversion after one day | Link existing entry or record outcome |
| Project inactivity | Active project with no linked record for 30 days since last activity or start | Inspect project |
| Learning change | Comparable elapsed windows differ by at least 30 recorded minutes | Show dates, minutes and contributing records |
| Follow-up | Explicit reminder due at or before now | Open source or snooze |
| Unsupported achievement | Achievement with zero attached evidence rows | Offer evidence editor without questioning validity |
| Weekly review | Prior Monday–Sunday contains entries and no finalized review | Open populated review |
| Backup due | Reuse configured 0/off, 7, 14, 30 or 90 days and last export time | Open backup preview. Explain that file availability is unknown |

Allow disabling each rule, editing bounded day/minute thresholds, dismissing this occurrence and snoozing to a future instant. Re-evaluate on writes, focus, local rollover and due times while open. Suppress dismissed events until source condition changes or a new period begins. No repeated prompt for an unchanged event. Closed-app delivery is unverified and cannot be relied on. Catch up on reopen with in-app reminders. Avoid OS notification permissions and lock-screen exposure.

## History and reviews

Use local Gregorian date strings, inclusive bounds and calendar arithmetic independent of DST. Keep event timestamps UTC. Refresh today on focus and day changes. Time Machine filters current active entries by occurredOn through the selected day. Show current labels and current edited text with a reconstruction notice. Later edits, imports and deletions can change these results. Do not infer past profile, project membership or proficiency. A saved review can freeze explicitly dated aggregate values and commentary at finalization with calculation version and source references. It captures only those facts. No complete historical application snapshots exist.

Reuse growth, dayCounts, minutes and periodRange. Count unique entries, distinct days and learning-category minutes only. Each tagged skill can receive full linked minutes, so never sum skill subtotals as total time. Keep declared practice stages. Separate current completed goals from completion events. Preserve project-entry counts under their existing label and show unique workspace completions separately. Use range end as streak anchor for historical windows. Default to prior equal elapsed calendar days, clipping to the shorter available span for month/year comparisons. Show both ranges and flag truncation. Allow labeled full-period and custom comparisons. Show absolute differences and suppress percentage change for a zero denominator. Empty periods display no recorded activity. Handle Feb 29, year boundaries and future-dated records explicitly. Retain Wrapped's labeled full-prior comparison as an option.

Reviews share one editor and period key. Present computed facts, optional reflection, selected sources and one optional next action. Require confirmation to create a task. Reopening a review must reuse its key. Exclude commentary from all sharing by default.

## Identity and output

Use one document builder for Passport, portfolio sections, story prompts and resume claims. Start empty. Select individual profile fields, journal rows, outcomes, skills, goal steps and evidence URLs. Require explicit approval for each included field. Keep IDs, revisions and provenance in the local editor only. Exclude reflections, evidence notes, draft text and review commentary. Show a privacy reminder for manually entered content. Missing STAR results stay blank. A changed, missing or trashed source invalidates approval before export.

Build a single confirmed projection, then edit and preview it in the selected format. Recheck the revision and workspace before copy, download or print. Reuse professionalDraft, serializeShare and downloadText. Escape raw HTML and Markdown, validate HTTP(S) links without credentials, prohibit remote embeds and active markup. Present printable HTML with local fonts and print CSS. Use the browser print dialog with Save as PDF where supported. Explain headers, file destination and cancellation. Test offline, long Unicode text, page breaks and hostile markup. Continue readable text and summary JSON. No hosting or automatic publication.
