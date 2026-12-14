# Architecture and local data

## Stack and boundaries

| Area | Decision and tradeoff |
| --- | --- |
| Application | React, TypeScript, Vite and lightweight hash routing suit static deployments and typed components. One client bundle with bundled assets, lazy routes where useful and precache for every core route. No backend or runtime API |
| UI | Tailwind plus native controls and small shared primitives. Avoid a second UI library. System fonts and local icons keep offline behavior predictable |
| Storage | IndexedDB with Dexie for typed tables, observable reads, explicit transactions and upgrades. Native IndexedDB would reduce dependencies but increase maintenance. Avoid localStorage for diary records. [Dexie versions](https://dexie.org/docs/Version/Version) · [Transactions](https://dexie.org/docs/Transaction/Transaction) |
| Visualization | Recharts for monthly/chart views if one chart dependency meets bundle and accessibility gates. Use CSS for the heatmap and React-rendered SVG for the bounded map. Skip general graph engines, force-layout simulation and graph persistence |
| Protection and PWA | Web Crypto for backup. Vite PWA plugin with generated Workbox service worker and prompted updates, reducing hand-written cache rules. Files remain under one stable, dedicated HTTPS origin. [Update guide](https://vite-pwa-org.netlify.app/guide/prompt-for-update.html) |
| Tests and hosting | Vitest for domain and storage integration, Playwright against the production build. GitHub Actions for CI. Prefer GitHub Pages on a dedicated stable hostname with security-policy checks, or header-capable static hosting if those checks fail. [GitHub Pages workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) |

Proposed layout after Build approval: `src/app/` for routes and shell, `src/features/` for profile, journal, insights, skills, map, share and recovery, `src/domain/` for pure records/invariants/metrics, `src/data/` for Dexie and repositories, `src/platform/` for PWA, files and Web Crypto adapters, and `src/ui/` for shared components. Keep test fixtures synthetic and use `tests/e2e/` for browser journeys. UI calls feature services, which validate through the domain and write through repositories; never place crypto, DB updates or metric rules in UI components.

## IndexedDB schema v1

One DB per origin and browser profile. IDs are generated UUIDs except stable built-in category IDs and singletons. Dates use validated Gregorian `YYYY-MM-DD` strings, persisted unchanged. Technical timestamps are UTC instants. All persisted records have explicit shapes and primitive field limits.

| Table | Primary key and indexes | Fields and relationships |
| --- | --- | --- |
| profiles | `id` singleton `local` | Optional displayName, headline, careerStage, bio, createdAt, updatedAt |
| categories | `id, &nameKey` | label, normalized nameKey, builtIn. Entry references one category |
| entries | `id, occurredOn, categoryId, [categoryId+occurredOn]` | title, contribution, outcome, privateReflection, optional integer durationMinutes, createdAt, updatedAt, revision. Many skills and evidence references |
| skills | `id, &nameKey` | label and normalized nameKey |
| entrySkills | `[entryId+skillId], entryId, skillId` | Stage of the skill in this entry: learning, applied or demonstrated |
| evidence | `id, entryId` | User label, type reference/note, optional HTTPS/HTTP URL for references or plain-text note. May support one or more tag assignments on the same entry through optional unique skill IDs |
| entryLinks | `[fromId+kind+toId], fromId, toId` | Explicit `supports` or `related` link between two entries. `related` stores sorted endpoints; `supports` is directional |
| settings | `id` singleton `local` | Local preferences and last successful backup creation time. Excluded from backup payload |

Chronological order is occurredOn descending, then createdAt descending and ID ascending for stable ties. Use indexes for date/category and join skill-filtered entry IDs. Search normalized title and text locally using bounded reads and debouncing. No external search or persistent text index for v1.

Normalize names with Unicode NFKC, trimmed/collapsed whitespace and consistent locale-independent case folding. Persist canonical names and recompute on import. Singletons, built-ins and unique indexes prevent duplicates. Validate parent existence and scope of evidence skill associations. Removing a skill assignment removes its evidence association, preserving the underlying evidence. Entry delete atomically removes skill joins, evidence and inbound/outbound relationships. Category delete requires reassignment to another category or zero usages. Skill removal clears joins and evidence associations atomically. Block dangling links, duplicate relationships and self-links. Update with expected revisions or re-read confined to the write transaction so other tabs and restore cannot silently overwrite stale edits.

Use sequential declared Dexie versions and deterministic transactional migrations, with fixture tests for each historical version. Backup versions evolve independently. Handle a blocked upgrade by asking users to finish editing and close or reload other tabs. On version change stop writes, release the old connection and require a compatible app reload. An app-level supported-schema check must block incompatible old bundles. Never clear DB on failure. Rehearse rollback via a forward-compatible fix if the DB already upgraded. Encourage backup before a migration.

## Offline lifecycle

First online setup fetches the app, registers its service worker in HTTPS context, and precaches shell, code chunks, manifest assets and icons. Report offline readiness only once the worker controls the page and required assets are available. Use app-scope navigation fallback and precache only approved static asset URLs. Bundle resources and keep diary records entirely in IndexedDB. No background sync, diary fetching, runtime HTML from external sources, or caching of backup files. Expose install guidance when the browser permits it. [Service worker context](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerGlobalScope)

Once ready, close, reopen and navigate to all core routes offline. Use a prompted update after a new cache is ready and current edits are saved or discarded. Clean up obsolete app caches only. Keep primary data independent of worker cache cleanup. Request persistent storage after user interaction when supported, report the actual result, and explain origin, browser-profile and site-data boundaries. Quota failure must leave committed state intact. [Storage quotas and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
