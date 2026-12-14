# Stage 04 test report

## Environment and baseline

Windows test workspace, Node 24.22.1, npm 11.19.1, Vite 7.3.8, Vitest 3.2.7, Playwright 1.66.0 and installed desktop Chrome. Node reported Ryzen 7 260, 16 available logical processors and approximately 15 GiB of RAM. This was a development host, not the planned physical mid-range reference device.

| Check | Baseline | Stage 04 result |
| --- | --- | --- |
| Dependency inspection and lock dry-run | Installed direct dependencies resolved and npm offline dry-run completed | Installed tree verified again. A real clean install in disposable scratch blocked on an uncached `yallist` archive |
| TypeScript and production build | Passed | Passed. Workbox emitted the production worker and 10 precached entries (466.61 KiB) |
| Vitest | 26 passed | 33 passed across 4 files |
| Playwright production preview | 4 passed | 9 passed in 12.0 s, exit 0 |
| Performance | 2,000-entry warm reload median was 2,440.1 ms; 10,000-entry attempt stopped at the 5 s journal-heading wait | All requested sizes plus the 2,000-entry reference completed, including clean offline restore |
| Coverage | Provider absent | `vitest run --coverage.enabled --coverage.provider=v8` reported missing `@vitest/coverage-v8`; no percentage is claimed |
| Lint and formatting tools | No configured ESLint or formatter | No such scripts were configured; staged whitespace check performed separately |
| Dependency advisories and extra engines | Audit registry DNS failure; Firefox/WebKit bundles absent | Audit and separate Firefox/WebKit download attempts were blocked by DNS; installed Firefox launch also failed |

## Functional and security outcomes

The nine browser cases covered onboarding and profile editing, diary CRUD, touch timeline expansion, career intelligence, explicit skill evidence, goals, Wrapped, differentiated sharing and recovery exports, a clean offline restore, a populated merge, and destructive-action cancellation. They ran against the built PWA with the configured static-host headers applied locally. Failed-password, malformed file, wrong-version and oversize cases rejected input; unrelated records persisted. Unit cases exercise tampering, unsafe links, cross-type identifier collisions, legacy migration, stale previews and a forced late-write transaction failure. Large clean restores check every fixture entry title and duration, and verify its restored skill association belongs to an existing entry with the expected shared skill and progression.

The browser request assertions saw no transmitted diary content, passwords or keys in the exercised offline, restore and professional sharing flows. Malicious-looking markup remained literal in the journal and escaped in printable HTML. Clipboard denial left the downloadable summary available; exported bytes matched the preview. The rejected selective-backup scope and cross-type collision regressions verify earlier failures, not just happy paths.

## Responsive and accessibility

Verified 360/390/768/1366/1920 px for journal, growth, calendar, map and recovery navigation with no whole-page horizontal overflow. Verified mobile touch emulation for timeline pagination, keyboard focus on opening/closing the journal dialog, role-based navigation, map reduced motion and one representative foreground/background contrast threshold. Reviewed two real screenshots of fictional content. This is bounded automated and screenshot evidence, not a complete WCAG, screen-reader or physical device audit.

- [Mobile calendar screenshot](../../evidence/04-test/calendar-390.png)
- [Laptop growth screenshot](../../evidence/04-test/growth-1366.png)

## Performance method and raw measurements

Synthetic entries had one associated skill each, known duration and stable fixture IDs. The same harness ran before and after the timeline change. Samples include Playwright interaction/wait time, not only isolated JavaScript. Browser warm offline journal load measures reload to the first usable journal entry; search measures typing to the visible result count. Those two and raw IndexedDB reads use the median of five samples. Dashboard, calendar, map, backup preview, encryption/download, unlock preview and restore use one observed sample per fixture size. Heap is a Chromium CDP renderer-JS snapshot at the map page, not total application memory. Data sizes meet the planned scenario and intentionally use short synthetic fields.

[Before-fix measurements](../../evidence/04-test/performance-baseline.json) · [Final raw measurements](../../evidence/04-test/performance.json)

| Fictional entries | IndexedDB read median | Offline boot median | Search median | Dashboard / calendar / map | Backup download / restore apply | Map JS heap |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 5.7 ms | 99.7 ms | 15.2 ms | 45.0 / 124.0 / 109.1 ms | 245.3 / 86.1 ms | 13.2 MiB |
| 1,000 | 40.2 ms | 147.5 ms | 17.4 ms | 53.5 / 54.3 / 109.6 ms | 202.0 / 388.9 ms | 25.9 MiB |
| 2,000 | 92.7 ms | 167.4 ms | 18.9 ms | 67.3 / 45.8 / 168.5 ms | 218.4 / 883.5 ms | 15.2 MiB |
| 10,000 | 423.6 ms | 911.1 ms | 31.1 ms | 117.7 / 49.5 / 506.9 ms | 358.0 / 3,080.9 ms | 45.1 MiB |

The 10,000-entry baseline is a timeout, not a measured duration. After limiting initial rendering, the 2,000-entry startup budget was met on this host and the 10,000-entry offline restore finished with the fixture relationships intact.

## Boundaries and handoff

The [traceability matrix](requirements-traceability.md), [defect register](defect-register.md) and [release decision](release-readiness.md) record remaining gates. Live IndexedDB is not encrypted by CareerDiary. The tests do not certify Android installs, Safari/iOS, actual deployed HTTPS, quota exhaustion or the dependency advisory state. This stage used no real diary data and did not deploy or begin Stage 05.
