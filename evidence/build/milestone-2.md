# Build evidence — Milestone 2

## Session and decisions

- The owner authorized Career Intelligence and Professional Growth. Milestone 3 remains separate.
- Codex used workspace inspection, targeted patches, shell commands, browser automation through Playwright, automated date and migration tests, and Git in the existing writable companion checkout. Exact runtime model and reasoning effort were unavailable from observable session settings.
- The growth dashboard uses native metres and text summaries to keep values keyboard- and screen-reader-readable without introducing a chart runtime. The map uses bounded SVG and a matching list. Calendar, search and visualization read the same live Dexie snapshot.
- Added Dexie v2 goal records and a non-destructive certification category migration. The test opens a v1 database and verifies old profile, journal, evidence and skill associations after upgrade, including a conflicting pre-existing category name.
- Skill stages are user-declared. Demonstrated requires explicit evidence from that entry. Goals have milestone completion history. Project completion is explicit and never inferred from entry text. See [calculation rules](../../docs/build/career-intelligence.md).
- The initial graph test showed a goal could fall beyond the visible cap. Direct relations now have priority. The empty-map test also caught an omitted-node count when no focus existed. The mobile goal browser test initially expected a controlled checkbox to tick synchronously; it now checks the persisted result after the Dexie update. The calendar browser test covers keyboard navigation to February 29.

## Commands and validation

| Command | Observed outcome |
| --- | --- |
| Baseline `npm test` | 8 foundation cases passed before changing source |
| Baseline `npm run test:e2e` | Typecheck/build and both Milestone 1 scenarios passed, including offline journal CRUD with no observed diary-content requests |
| Milestone 2 `npm test` | 16 cases passed, including eight new domain and storage cases |
| Milestone 2 `npm run test:e2e` | TypeScript and Vite production build passed. Workbox generated `dist/sw.js` with 10 precache entries. Both foundation scenarios and the offline growth workflow passed in Chrome (3 passed in 5.1s, exit 0) |

The added browser workflow uses fictional data at a 360 px viewport. It opens the production PWA offline, records learning on a leap-year date, checks growth and heatmap totals, associates evidence, explores the map, completes a goal, reloads and searches local records. No Vercel deployment or cross-browser/mobile-device performance benchmark was performed.

## Source history

The project checkout initially held the Understand commit plus working files. The existing companion checkout preserves the Understand, Plan and Milestone 1 source history. `e98c656` records the already verified Windows and offline foundation fixes and lockfile separately from the Milestone 2 changes.
