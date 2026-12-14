# Product requirements

CareerDiary gives individuals a private place to record, understand, preserve and selectively share their professional journeys. The first audience is final-year students and recent graduates. The same local profile, categories, evidence and relationships accommodate working professionals and recurring work reviews.

Jobs include capturing a learning session while details are fresh, reviewing development over a month, retrieving evidence of a skill, preparing an interview or portfolio story, and recovering a diary after device loss. Hypotheses about capture habits, the utility of the graph and the relative importance of sharing versus reflection remain open. See [user research](../understand/user-research.md).

## Functional requirements

P0 is a launch blocker. P1 is required in the approved competition release, with minimal UI and conventional interactions. P2 is secondary and is pulled only after required acceptance gates pass.

| ID | Priority | Requirement |
| --- | --- | --- |
| F01 | P0 | Create or edit a single local professional profile with optional display name, headline, career stage and bio. Allow skipping setup and accessing the diary immediately without sign-in |
| F02 | P0 | Create, edit, delete and organize entries with date, category and title. Optional contribution, outcome, private reflection, minutes, skills and evidence references. Built-in categories cover Learning, Skills, Projects, Work, Examinations, Interviews, Achievements, Failures, Reflections and Goals. Allow custom categories |
| F03 | P0 | Retrieve entries in a reverse chronological timeline and a month calendar. Search local text and filter by date range, category and skill. Calendar day selection exposes its entries through a keyboard-accessible list |
| F04 | P1 | Show growth counts, heatmap, learning hours and monthly summaries with explicit metric definitions and empty states |
| F05 | P0 | Show skill journeys with dated source entries and user-selected evidence references |
| F06 | P1 | Show a lightweight, focused map of explicit entry relationships and shared skills, with source navigation and a text equivalent |
| F07 | P0 | Compose an interview, resume or portfolio summary locally. Preview exactly which fields will be copied or exported. Sensitive fields remain excluded by default |
| F08 | P0 | Use the app offline after setup. A setup readiness indicator distinguishes a cache-ready app from a normal online load |
| F09 | P0 | Create passphrase-protected encrypted backups, restore into a clean store or merge safely, validate files and prevent repeated imports from duplicating records. Export chosen shareable fields separately |
| F10 | P2 | Advanced analytics, full graph navigation, Career Wrapped enhancements and certificate attachments. First reduce advanced graph and chart behavior and omit all P2 work if required acceptance is at risk |

Defer online accounts, device registration, cross-device sync and runtime AI. Goal and exam records reuse the journal flow. The release requires no backend, telemetry, remote diary storage or external AI processing. Browser-hosted assets are the only automatic network traffic.

## Non-functional requirements

| ID | Requirement |
| --- | --- |
| N01 | Privacy control. No diary data in requests, URLs, caches, diagnostics, analytics, or CI uploads. Share is explicit and field-scoped |
| N02 | Recoverability. Multi-entity writes are atomic, migration is versioned, and invalid or interrupted import preserves committed data. Backup creation and restore must work offline |
| N03 | Accessibility. Keyboard-operable routes, forms, dialogs and calendar. Visible focus and errors, labels for controls, screen-reader text for visualizations, support for reduced motion, and legible layouts at 360 px and desktop |
| N04 | Responsiveness. On a documented mid-range reference device and 2,000-entry fictional fixture, target a median under 300 ms for local search/filter results and under 2 seconds for interactive warmed offline load, over five runs. Measure and record actual environment and outcomes |
| N05 | Deployment and compatibility. Static HTTPS with install and offline verification on desktop Chromium and Android Chrome. Firefox desktop and Safari/iOS are compatibility checks, with supported behaviors and limitations recorded from actual runs |
| N06 | Maintainability. Strict TypeScript, domain logic outside components, declared schema/backup contracts, locked dependencies and reproducible build/test commands |

## Success indicators

Release acceptance is defined in [delivery and validation](delivery.md). Proposed formative targets use five primary users: four can save a representative entry in 60 seconds and four can retrieve an evidence-linked story and prepare a summary in three minutes. Also observe whether they can find and restore a fictional backup without coaching. Track unprompted return after a new event in a short trial when participants are available. Record actual denominators, failures and comparison with participants' existing workflow. All targets and research outcomes are pending.
