# Growth, skill journeys and knowledge map

## Calculation rules

| Output | Rule |
| --- | --- |
| Activity heatmap | One cell per Gregorian date, count all non-deleted entries on occurredOn once, regardless of skill count. Four bands: 0, 1, 2–3, 4+. Provide date/count labels and drill-down to that exact date |
| Learning hours | Sum optional whole positive durationMinutes on entries using the stable built-in Learning category ID. Missing duration contributes zero and is tracked separately from entries with time. Display minutes converted to hours with at most one decimal, while retaining raw minutes for totals. Recategorizing changes inclusion |
| Monthly summary | Group by year/month of occurredOn. Count entries, active days, minutes, entries per category and distinct skills touched. Use explicit outcomes from entries only. Show current month as partial, and distinguish no entries from no time recorded |
| Growth views | Plot monthly entry counts and learning hours separately, with category distribution or a labelled comparison table. Avoid growth percentages when the comparison denominator is zero. All metrics derive from current data and change on edit/delete or restore |
| Skill journey | List assignment records by occurredOn ascending, then createdAt and ID. Show learning, applied and demonstrated as user-entered activity labels. Demonstrated requires a reference for that skill on the entry. Report counts per label, first/last activity, most recent label and any evidence links. No score or inferred proficiency |

For skills, if an edit removes the last qualifying evidence for a demonstrated label, require an explicit reassignment or label change in the same save. A reference may be a marked local evidence note or a user-entered artifact URL and is not independently verified. Show distinctions. Minutes and activity intensity do not establish mastery. Date-only values avoid UTC offset day shifts, with today computed from local calendar time. Test leap day, year/month boundaries, timezone changes, missing durations, duplicate skill joins and changes after restore.

## Knowledge map

Nodes are entries and skills. An entry-to-entry edge shows a persisted explicit relationship. Entry-to-skill edges show persisted skill assignments. Entries sharing a skill connect through that skill node, so use no inference, no redundant entry clique and no duplicated edges. Direction labels distinguish supports and related. A graph is derived on demand from normalized tables and is never stored or imported as an independent state.

From one selected entry show explicit neighbors, up to five of its skill tags, and related entries through visible tags. From one skill show its linked entries and explicit relationships among visible nodes. Cap each view at 24 total nodes, include the focus, order explicit entry neighbors first, then skills by canonical key and related entries by most recent date with stable ID ties. Deduplicate nodes/edges, show omitted counts, and allow following a source or narrowing the view. Use a two-column deterministic layout in small SVG, with a keyboard-operable list as the functional navigation and equivalent source links. Skip panning, physics, graph search and full-network statistics.
