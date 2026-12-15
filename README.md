# CareerDiary

**A private, offline-capable journal for your professional growth.**

Project outcomes, learning notes and evidence tend to scatter across tools. When an interview or review comes around, useful details are hard to retrieve. CareerDiary gives final-year students, recent graduates and working professionals a dedicated local workspace to capture what they did, see patterns in their activity and prepare evidence-backed summaries they choose to share.

| Implemented | What it does |
| --- | --- |
| Capture | Profile, journal CRUD, custom categories, skill labels and evidence |
| Explore | Timeline, calendar, heatmap, Growth, Skills, Knowledge map, Goals and search |
| Share | Career Wrapped and editable professional summaries with field-scoped export |
| Recover | Passphrase-protected backups, conflict preview and atomic restore |
| Work offline | Installable PWA and cached application shell after online setup |

![Growth dashboard with fictional records](evidence/04-test/growth-1366.png)

[Mobile calendar screenshot](evidence/04-test/calendar-390.png) · Both captures come from Stage 04 Chrome runs using fictional data.

## Run locally

Use Node.js 24 LTS and npm. The package declares Node 22.12 or later; use a Node release supported by the locked tooling. Open a checkout of the [configured repository](https://github.com/sivakumar6678/CareerDairy) that includes the desired documentation branch.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. For the production build and offline workflow:

```sh
npm run build
npm run preview
```

Visit preview online, wait for **Ready offline**, then reopen that same origin and profile while disconnected. Installation depends on the browser. On Windows, the end-to-end suite defaults to installed Google Chrome. On other systems, provision Playwright Chromium using `npx playwright install chromium` if needed.

```sh
npm run typecheck
npm test
npm run test:e2e
```

The E2E command builds and tests production assets. See the [test guide](docs/test/strategy.md) for browser overrides and benchmarks.

## Design and ownership

React, TypeScript and Vite provide the UI. Tailwind and Lucide provide styles and icons. Dexie manages IndexedDB; domain functions compute growth and map data from a local snapshot. Workbox precaches static assets, and Web Crypto protects exported backups. There is no account or diary backend.

**Live IndexedDB is unencrypted by CareerDiary.** Data is tied to a browser profile and app origin. Export an encrypted backup before clearing data or migrating. Professional sharing uses a separate readable export that omits private fields by default.

| Path | Purpose |
| --- | --- |
| `src/app`, `src/features` | Navigation, workspace views and workflows |
| `src/domain`, `src/data`, `src/platform` | Rules, Dexie repositories and browser adapters |
| `public`, `tests` | Install assets and behavioral checks |
| `docs`, `evidence` | Product and implementation docs, lifecycle evidence |

## Documentation and project status

- [User guide](docs/user-guide.md), [architecture](docs/architecture.md), [database](docs/database.md)
- [Privacy](PRIVACY.md), [security](SECURITY.md), [backup details](docs/build/data-ownership.md), [growth metrics](docs/build/career-intelligence.md)
- [Contribution guide](CONTRIBUTING.md), [unreleased changelog](CHANGELOG.md), [requirements](docs/plan/prd.md), [test results](docs/test/report.md), [release gates](docs/review/release-readiness.md)

CareerDiary is a solo project prepared for the GeeksforGeeks × OpenAI Codex Build Challenge. See the [submission checklist](docs/submission.md), [demo script](docs/demo.md) and [Codex Evidence Pack](evidence/README.md). There is no verified live release URL. Ship and Automate are pending. Broader browser and physical-device checks remain open, and four moderate development/build-chain findings remain documented. Live-store encryption, accounts, sync and runtime AI are outside the current scope.

No project license is currently declared. A public repository does not by itself grant open-source reuse rights. MIT is a proposed option pending owner approval. See [contributing](CONTRIBUTING.md) before opening changes.
