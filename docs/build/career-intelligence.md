# Career intelligence

## Growth calculations

| Metric | Definition |
| --- | --- |
| Activities and active days | Number of journal entries and distinct entry dates in the selected range |
| Learning hours | Sum of user-entered minutes on entries in the built-in Learning category, converted to hours. Missing times contribute zero |
| Skills explored and practiced | Distinct skills associated with entries in the range. Practiced includes entries declared Practiced, Applied or Demonstrated |
| Completed projects and achievements | Projects explicitly marked complete in their entry, counted on the entry date, and entries in the built-in Achievements category |
| Completed goals | Goals presently completed with a completion date in range. A reopened goal retains its completion history but leaves this count |
| Current and longest streaks | Consecutive distinct recorded days in range up to today. The current run must end today or yesterday. A historical custom range can report a longest run with no current run |
| Monthly activity | Entries and learning minutes grouped by local diary date. Charts show up to 24 recent displayed months and include zero months for bounded short ranges |
| Skill-wise learning time | Learning minutes on entries associated with that skill. An entry's whole duration appears under each attached skill, so skill totals may overlap |
| Heatmap | Each entry contributes once to its recorded day. Bands are 0, 1, 2–3, and 4 or more entries |
| Goal progress | Checked milestones divided by all milestones and rounded to a percentage. A goal with zero milestones has 0% progress. A goal completes when all its milestones are checked |
| Observations | Rule-based summaries from the current month, previous month, recent skill activity and goal dates. Current month is month-to-date. These describe recorded activity |

Preset periods end today and weeks start on Monday. Custom bounds are inclusive. Today follows device-local time and refreshes while the app is open. Calendar arithmetic uses Gregorian date-only values and UTC math to avoid daylight-saving shifts. The app never derives competency or career outcomes from time.

## Evidence and relationships

The Skills workspace can add and group skills, associate existing records, declare progression and connect a specific evidence reference. Demonstrated requires a linked evidence item. The inherited storage value `learning` is shown as Learned in the Skills workspace. Renaming a skill preserves its ID and associations. An artifact represents user-provided evidence without independent verification.

The knowledge map uses skill assignments, explicit journal links, and the skill or record links users add to goals. The focus neighborhood is capped at 24 nodes. Explicit links take precedence, then connected skills and goals, then journal records. The SVG supports inspection and zoom, with a keyboard-operable list of visible nodes and labelled relationships. Filtering limits record-category neighbors while keeping a selected source visible. No relationship is created from titles or text similarity.

Search matches normalized words across journal text, categories, skills and evidence fields. Goal results include milestone titles and target dates. Standalone skill results match name and group. Results open local details. IDs and search text remain in memory.

## Schema and offline behavior

Dexie v2 adds a goals table and the Certifications category. Existing records, joins, dates, evidence, and keys are preserved. If v1 already has a category named Certifications, migration preserves that user's category and ID. Completed project is an optional field with a false default for old records. Goal changes and relationship edits are transactional, and journal deletion also clears goal references. Offline use after initial PWA setup uses only cached app assets and on-device data. Native browser inspection is limited to the verified Windows Chrome environment for this milestone.
