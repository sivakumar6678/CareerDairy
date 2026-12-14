# Build evidence — Milestone 3

## Decisions and capabilities

- The owner authorized privacy, recovery and selective professional sharing. The previous baseline passed 16 Vitest cases, TypeScript and production build, and three Chrome browser scenarios before any feature implementation.
- Codex inspected the source, plans and existing competition evidence, checked crypto guidance, implemented targeted changes, ran PowerShell and Node commands, verified local IndexedDB with Vitest, and exercised the production PWA with Playwright. Exact model and reasoning effort were unavailable from observable session settings.
- Chose the approved versioned AES-GCM envelope and authenticated header, with no added dependencies. This implementation uses existing Dexie v2 stores. Operational backup metadata is an optional property in the existing settings record.
- Kept recovery archives and professional export projections separate. Made backups encrypted-only. Import authenticates before validation, requires a reviewed preview, compares the current workspace with the preview in the write transaction and rejects a result that would leave broken relationships.
- The malformed-payload test first exposed a generic error for missing evidence parents. The message now names the broken relationship. An offline browser run exposed an ambiguous locator after the show-password control was added; the test now targets the exact restore field.
- Preserved history by using the existing writable companion Git checkout descended from `a0889b4`. Commit `82cb760` records the crypto, backup model, transactional restore, and export projection. The original project checkout keeps its existing history and working files.

## Execution evidence

| Command | Actual outcome |
| --- | --- |
| Baseline `npm test`, `npm run test:e2e` | 16 unit/integration cases and 3 browser scenarios passed before edits; TypeScript and PWA build passed |
| Milestone `npm test` | 26 unit/integration cases passed across journal, growth and ownership |
| Milestone `npm run test:e2e` | TypeScript and production build passed. Workbox precached 10 entries (466.03 KiB). Chrome passed all four browser scenarios in 7.0 seconds; exit code 0 |
| Node Web Crypto sample | Five PBKDF2 derivations took 77, 73, 74, 75, 75 ms in this Windows workspace; median 75 ms |
| `npm audit --omit=dev --fetch-retries=0` | Blocked by DNS resolution for the npm registry. No audit conclusion is recorded |

The new production-browser acceptance scenario creates a fictional journal record, reviews Growth and Wrapped, edits and downloads a JSON professional summary, downloads an encrypted archive, and restores it into an independently created clean browser context while offline. It verifies wrong-password rejection, restored private notes, an in-app backup reminder, and the typed local deletion gate. The scenario observed no cross-origin requests or request bodies. Existing offline capture/edit/delete, mobile persistence and the offline growth workflow were also rerun.

Unit/integration cases cover random salt/IV, authentication, wrong passwords, corruption, invalid and oversized files, schema migration and dependency validation, full and selective restore, duplicate detection, conflicts, stale preview, rollback, field exclusion, safe export formats and Wrapped counts.

## Boundaries and formal Test handoff

Live IndexedDB is not encrypted by CareerDiary. Password recovery, independent security assessment, physical mobile-browser performance, dependency advisory verification and live Vercel checks are unverified. No dependency was added during this milestone. Formal Stage 04 Test has not begun. [Ownership guide](../../docs/build/data-ownership.md)
