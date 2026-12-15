# Contributing

Use Node.js 24 LTS and npm for the verified Windows path. The manifest declares Node 22.12 or later; the locked Vitest release declares support for Node 22.12+, 24+, or 26+. Install with `npm ci`, run `npm run dev`, and follow the [README commands](README.md#run-locally). Windows end-to-end tests default to installed Chrome; other environments use Playwright Chromium.

Branch from the intended integration branch, keep commits focused, and use `feat:`, `fix:`, `test:`, `chore:` or `docs:` subjects where useful. A proposed PR should identify behavior, verification commands and outcomes, user-data or migration impact, and changed docs. Use a review branch for sensitive fixes; follow [SECURITY.md](SECURITY.md) for confidential findings.

Keep strict TypeScript, isolate domain transformations and browser APIs from presentation, and route writes through repositories. Use stable IDs and revision checks; run database work in a transaction and do crypto outside it. Changes to IndexedDB or the archive format need migration fixtures and restore checks. Use semantic UI controls, keyboard alternatives, and reduced-motion support. Keep changes local-first and avoid new outbound processing without owner approval.

Run `npm run typecheck`, `npm test`, and `npm run test:e2e` for behavior changes. Include fixture-backed coverage for distinct edge cases. Use fictional records and passphrases in tests and screenshots, and keep credentials, real diaries and backup files outside Git. Update related documentation and the [evidence index](evidence/README.md) with actual validation, including blocked checks.
