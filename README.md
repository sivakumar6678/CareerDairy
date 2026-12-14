# CareerDiary

CareerDiary is a privacy-first professional memory and career intelligence platform. It helps students, recent graduates and, over time, working professionals record, understand, preserve and selectively share their professional journeys. The approved platform is an installable PWA that works offline after setup and keeps diary content on the device by default.

Stages 01 and 02 are approved. The Build Milestone 1 source covers onboarding, the local profile, journal editing, a timeline and offline shell. See the [Milestone 1 evidence](evidence/build/milestone-1.md) for verification status.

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

CareerDiary stores entries in IndexedDB in the active browser profile. The live store has no CareerDiary encryption. Clearing site data or losing access to that profile can remove access to entries. Encrypted backup and restore belong to Milestone 3. The journal starts empty, including in installed mode.

| Start here | Contents |
| --- | --- |
| [Stage 02 — Plan](docs/plan/README.md) | Product requirements, architecture, data protection and delivery |
| [Product discovery](docs/understand/discovery.md) | Users, pain hypotheses, use cases and product vision |
| [Competitive research](docs/understand/landscape.md) | Official product sources, overlap and candidate gap |
| [Scope and risks](docs/understand/scope-and-risks.md) | Feature priorities, feasibility and proposed success criteria |
| [User research](docs/understand/user-research.md) | Open questions, interview prompts and feedback thresholds |
| [Understand decisions](docs/understand/decisions.md) | Discovery proposals and how the owner resolved them |
| [Evidence index](evidence/README.md) | Lifecycle artifacts, status and evidence rules |
