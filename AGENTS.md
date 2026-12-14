# CareerDiary contributor instructions

- Current stage is Review. The owner authorized independent review and targeted fixes. Wait for approval before Stage 06 Document. Ensure Vercel remains a static HTTPS host with no diary backend.
- Keep the lifecycle in this order: Understand, Plan, Build, Test, Review, Document, Ship, Automate. Update the evidence index as artifacts are produced.
- Keep diary content on-device by default. Any outbound content flow, account requirement, telemetry or new sync design requires an explicit product decision.
- Use fictional diary data for demos and validation. Keep real diary content, secrets, raw interviews and identifying participant information out of Git, Codex inputs and submission artifacts.
- Cite external claims. Mark hypotheses, proposed decisions, verified observations and pending checks accurately. Log consequential decisions with rationale, alternatives, and owner approval when it happens.
- Document Codex use with observable inputs, actions and outputs. Record exact model and reasoning settings only when explicitly visible. Preserve genuine validation output, including failures, with sensitive data removed.
- Use the responsive installable PWA plan. Keep React/TypeScript/Vite, Tailwind, IndexedDB via Dexie and offline static asset caching. Keep UI, domain rules, storage and browser APIs separate. Use native controls, labelled chart alternatives and accessible keyboard navigation.
- Preserve typed schemas, transactional changes, migrations, and fixture-backed validation across supported versions. Use date-only values for diary dates and UTC timestamps for changes. Keep crypto and other non-database work outside write transactions.
- Keep diary content out of requests, URLs, asset caches, logs and diagnostics. Bundle assets, use safe text rendering and validate imports before writing. Share only explicitly selected fields via an identical preview/export projection.
- Distinguish protected backups from live browser storage. Never imply that the browser store is encrypted by CareerDiary. Use standard Web Crypto primitives and restore with transaction-backed duplicate and conflict handling.
- Gate releases on type checks, tests, offline/restore regression checks, and real deployment evidence. Consult the [Plan index](docs/plan/README.md) for architecture, scope and validation contracts.
