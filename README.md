# CareerDiary

CareerDiary is a privacy-first professional memory and career intelligence platform. It helps students, recent graduates and, over time, working professionals record, understand, preserve and selectively share their professional journeys. The approved platform is an installable PWA that works offline after setup and keeps diary content on the device by default.

CareerDiary includes a local journal, growth dashboard, activity calendar and heatmap, skills workspace, knowledge map, goal milestones, local search, encrypted backup and restore, professional sharing and Career Wrapped. See the [Build evidence](evidence/build/milestone-3.md), [metric definitions](docs/build/career-intelligence.md), [ownership guide](docs/build/data-ownership.md) and [Stage 04 test report](docs/test/report.md).

## Run locally

Use Node.js 22.12+ (or Node.js 24 LTS) and npm.

```sh
npm install
npm run dev
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Run `npm run preview` to inspect the production PWA. Visit it online, wait for **Ready offline**, then reopen it offline on the same origin and browser profile. For static HTTPS on Vercel, select the Vite preset and publish `dist`. Keep the production origin stable for local diary access.

On Windows, the end-to-end suite uses installed Google Chrome by default. Set `CAREERDIARY_BROWSER_CHANNEL=msedge` to use installed Microsoft Edge, or set `CAREERDIARY_CHROMIUM` to a browser executable. Playwright serves the production build on an available loopback port and closes its server when the worker finishes. Set `CAREERDIARY_E2E_PORT` only if you need a specific free port.

The project uses Rollup's Node WebAssembly build for compatibility with Windows Application Control. To migrate an existing native Rollup installation, explicitly run `npm install --save-dev --save-exact "rollup@npm:@rollup/wasm-node@4.71.0"`. Then run `node -p "require('./node_modules/rollup/package.json').name"` and confirm the result is `@rollup/wasm-node` before running the app or tests. Keep the refreshed lockfile.

CareerDiary stores entries in IndexedDB in the active browser profile. The live store has no CareerDiary encryption. Clearing site data or losing access to that profile can remove access to entries. Use Backup & restore to keep a portable encrypted copy and keep its password separately. The journal starts empty, including in installed mode.

| Start here | Contents |
| --- | --- |
| [Stage 02 — Plan](docs/plan/README.md) | Product requirements, architecture, data protection and delivery |
| [Product discovery](docs/understand/discovery.md) | Users, pain hypotheses, use cases and product vision |
| [Competitive research](docs/understand/landscape.md) | Official product sources, overlap and candidate gap |
| [Scope and risks](docs/understand/scope-and-risks.md) | Feature priorities, feasibility and proposed success criteria |
| [User research](docs/understand/user-research.md) | Open questions, interview prompts and feedback thresholds |
| [Understand decisions](docs/understand/decisions.md) | Discovery proposals and how the owner resolved them |
| [Evidence index](evidence/README.md) | Lifecycle artifacts, status and evidence rules |
