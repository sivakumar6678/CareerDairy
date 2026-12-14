# Stage 04 test strategy

Build milestones 1–3 are the baseline. Check behavioral outcomes against the [requirements](../plan/prd.md), [architecture](../plan/architecture.md), [acceptance gates](../plan/delivery.md) and [ownership design](../build/data-ownership.md). Use fictional entries, browser profiles and passwords for every run.

- Vitest uses fake IndexedDB for repeatable domain, migration, constraint, merge and rollback tests and Node Web Crypto for cryptographic checks. Browser tests exercise the actual IndexedDB implementation and Web Crypto.
- Playwright starts Vite preview on a per-worker local port. The fixture applies the configured Vercel response headers to the locally served production artifact. This checks configured policy behavior before deployment. The live host remains a separate gate.
- Baseline browser journeys cover onboarding, diary CRUD, local profile persistence, growth, calendar, skills, map, goals, search, Wrapped, sharing, recovery into an empty context, and offline reopen. Added journeys verify merge conflicts, repeated imports, broken files, destructive-action cancellation, keyboard focus, safe markup, exact shared bytes, and clipboard denial.
- The responsive test checks representative routes at 360, 390, 768, 1366 and 1920 px, reduced motion on graph nodes, one text/background contrast pair, and keyboard focus. Spot checks do not establish full accessibility conformance. [Playwright accessibility checks](https://playwright.dev/docs/accessibility-testing) · [W3C contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- The separate benchmark exercises the built application with labeled synthetic data. It measures median browser-driven reload and search over five runs, IndexedDB reads over five runs, and single route/export/restore samples per data size. Chromium heap is a renderer JavaScript snapshot at the map page, with no forced garbage collection. See the report for environment and methodology limitations.

## Commands

```text
npm ls --depth=0
npm ci --dry-run --offline --ignore-scripts --no-audit --no-fund
npm run typecheck
npm test
npm run test:e2e
npm exec -- playwright test --config playwright.bench.config.ts
npm exec -- vitest run --coverage.enabled --coverage.provider=v8
npm audit --omit=dev --fetch-retries=0
```

The unit and browser suites preserve historical baseline tests. `npm run test:e2e` builds and serves the production PWA through the Playwright preview fixture. Set `CAREERDIARY_QA_SCREENSHOTS=1` for the fictional evidence captures. Set `CAREERDIARY_QA_BROWSER` to `firefox` or `webkit` after installing its Playwright binary. The default is installed Chrome on Windows. The benchmark defaults to 100, 1,000, 2,000 and 10,000 entries and writes a JSON sample to `evidence/04-test/performance.json`.

## Exit criteria

Review every requirement in the [traceability matrix](requirements-traceability.md) and every reproduced problem in the [defect register](defect-register.md). Require passing builds and core production-browser journeys, no known unresolved functional data-loss defect, and explicit treatment of compatibility, dependency advisories, accessibility, performance and live-host checks. Stage 04 can finish with a documented release hold. Approval for formal Stage 05 Review remains with the owner.
