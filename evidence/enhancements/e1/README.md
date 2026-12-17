# Enhancement E1 · Experience and Design

15 December 2026 · Windows · Node 24.22.1 · npm 11.19.1

## Plan

The owner approved E0 and authorized E1. The [E0 audit](../e0/README.md) recorded a 190 px mobile navigation area at 390 px and a 583 px desktop list at 1366 px. E1 retains the journal as the default route and adds a command center at Home. The desktop sidebar groups existing workspaces. The mobile bar makes capture directly reachable and labels the planner as planned. The [feature matrix](../../../docs/enhancements/FEATURE_GAP_ANALYSIS.md#status-after-e1) covers all 31 enhancements.

The primary checkout at `K:/Projects/CareerDairy` was on `master` at `75e59a9` and already contained an unfinished E1 implementation and E0 artifacts. `version-2` pointed to `a680565`. The primary Git metadata is read-only under the workspace policy. `git switch -c enhancement/e1` failed to create the ref. The E0 checkout and `git bundle verify K:/workspace/careerdiary-e0.bundle` confirmed that `1eefeeb` is a child of `75e59a9` and contains the same E0 documents and captures already present in the primary tree. A writable clone of that bundle at `K:/workspace/careerdiary-e1` preserves the original E0 commit and hosts `enhancement/e1`. The primary paths retain the completed working files. The stable branch refs and remote history stand at their original commits.

## Build

Commit `703a55a` implements the E1 experience and tests. The companion documentation commit follows it on the same branch. Codex used Git and workspace inspection, terminal execution, source edits, automated tests and Playwright screenshots. The exact model identifier and reasoning effort were unavailable in the session.

- Home shows a local-profile greeting, recent activities, recorded learning, active goals and rule-based observations. Shared styles cover surfaces, text, controls, charts, focus and reduced motion. Native dialogs provide modal focus containment and return.
- Quick Capture opens throughout the app, with **Alt+N** outside editing contexts and a direct mobile action. The compact editor expands into the existing detailed form. The 10–15 second goal is a design target. Usability timing was unmeasured.
- Eleven built-in templates use existing categories and journal fields. Custom templates store validated category, name, contribution and outcome defaults. Favorites and previews are available. Custom template favorites travel in full backups.
- New-entry drafts save to IndexedDB independently of completed activities. A successful save converts the stable draft ID into an entry, writes the journal associations and removes the draft in one transaction. Draft conversion excludes duplicate entries even when two submissions reach the repository. Changed existing entries retain the existing revision and discard checks.
- Dexie v3 adds two stores for eleven total. Full encrypted archives contain drafts and custom templates. Legacy payloads 1 and 2 remain readable. Selective backups omit drafts and templates. Device appearance and built-in template favorites remain local. See the [schema reference](../../../docs/database.md) and [user guide](../../../docs/user-guide.md).

## Test

| Command | Observed result |
|---|---|
| Baseline `npm test` | 32 passed, 3 failed. Two failures came from an undefined capture identifier in the skill writer. One came from the legacy archive fixture |
| Baseline `npm run build` | Type checking failed on the goal state, undefined capture identifier, Dexie ordering and template type narrowing |
| Baseline `npx --no-install playwright test` | 11 passed, 1 failed in populated restore. Because the current build had failed, this run used the existing preview output and establishes only that browser baseline |
| Post-change `npm test` | 38 passed across six files in 5.52 s. Includes v2 fixture migration, validation, draft exclusion, concurrent conversion, encrypted v3 round trip, legacy v2 recovery and erasure. The existing suite exercises v1 normalization |
| Post-change `npm run test:e2e` with `CAREERDIARY_E1_SCREENSHOTS=1` | TypeScript and Vite passed, Vite built in 4.27 s and Workbox precached ten files at 490.25 KiB. Chrome passed 15 tests in 18.5 s against production preview. Includes offline reload, CRUD and recovery, theme persistence, mobile navigation, draft and template flows, all routes at 390 and 1366 px in both themes, keyboard focus and wider responsive spot checks |
| `npm audit --json` and `npm audit --omit=dev --fetch-retries=0 --json` | Both blocked. Registry DNS returned `ENOTFOUND registry.npmjs.org` |
| `git diff --check` and `git diff --check --cached` | Passed after removing trailing blank lines flagged by the first check |

## Review

The first integration run exposed a mobile regression expectation that assumed every link was directly visible, a detailed-editor focus regression, and two new assertions that used the wrong duration unit or queried an implicit textarea label too narrowly. The mobile scenarios now exercise More, detailed entry again focuses its heading and Quick Capture focuses its title, and the assertions verify rendered units and accessible roles. The previous archive test now constructs the actual legacy payload without new tables. Registry access prevented adding ESLint. Browser verification used Chrome with emulated viewports and targeted contrast checks. Physical devices, Firefox, WebKit, comprehensive assistive technology review and live HTTPS verification remain open.

### Screenshots

Playwright captured fictional journal data. The two comparison pairs use the same entry title, date, 90-minute duration and viewport dimensions.

| View | E0 | E1 |
|---|---|---|
| Mobile Journal, 390 × 844 | [390.png](../e0/390.png) | [after-journal-390.png](after-journal-390.png) |
| Desktop Growth, 1366 × 844 | [1366.png](../e0/1366.png) | [after-growth-1366.png](after-growth-1366.png) |
| Home in light theme | | [after-home-1366.png](after-home-1366.png) |
| Home in dark theme | | [after-home-390-dark.png](after-home-390-dark.png) |

The next phase is E2 Productivity. Start with the planner's task model and transaction-backed outcome conversion after approval. Ship and Automate remain pending.
