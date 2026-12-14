# Build evidence — Milestone 1

Status: production build succeeded. All eight Vitest cases and both Playwright browser scenarios passed. The current end-to-end command exits successfully after both scenarios. No later milestone work was started.

| Field | Observed record |
| --- | --- |
| Owner approval | Understand and Plan approved. Build Milestone 1 authorized. Vercel static HTTPS selected. Live IndexedDB encryption deferred and protected backup retained for Milestone 3 |
| Codex surface | ChatGPT Work Mode, Windows PowerShell workspace |
| Model and effort | Exact model and reasoning-effort settings unavailable from observable session settings. No explicit choice was made during this session |
| Capabilities used | Workspace and Git inspection, targeted file edits, official technical documentation lookup, package diagnostics, local compiler and Node checks |
| Design decisions | Dexie v1 stores with stable built-ins and transactional writes. Native modal dialogs, restrained editorial journal UI, optional profile, a blank diary by default, and hash routes. Workbox precaches build assets and keeps diary data in IndexedDB. Vercel configuration uses static headers and hash navigation |
| Dedicated Plan commit | `af84fd1 docs: capture approved CareerDiary build plan`, made before implementation in a writable companion checkout seeded from existing Understand HEAD `4208fa4` |
| Git friction and recovery | Original `git add` failed with permission denied creating `.git/index.lock`. A local clone also failed to start Git’s shell in the sandbox. Exported original history using `git bundle create`, reconstructed the existing branch in a new writable repository, verified docs there and committed separately. Original checkout remains at `4208fa4` |

## Commands and results

- PowerShell enumerated Markdown and checked relative links. `git diff --check` and the separately staged Plan check passed. Git emitted line-ending conversion warnings only.
- `npm view` and `npm install` could not resolve the npm registry in this sandbox. The Yarn registry probe also returned `ENOTFOUND`. `npm install --offline` failed with `ENOTCACHED` for Playwright, including when the available local npm cache was checked.
- `npm run typecheck`, `npm test`, `npm run build` and `npm run test:e2e` were invoked. TypeScript or Vitest project binaries were unavailable after install failed. The e2e script stopped at the production build prerequisite and no browser acceptance result exists.
- A Node 24 inline assertion program against the actual domain module passed 11 assertions. It covered real date validation, local date formatting, Unicode normalization, safe URLs, invalid minutes and duplicate skill tags.
- TypeScript 5.9.3 from an existing local installation was invoked via `transpileModule`; 13 TS/TSX files transpiled with no syntax diagnostics. This exercised parsing/transformation only, without full dependency resolution or type checking.
- The same compiler passed a strict standalone type check of the dependency-free journal domain. PowerShell also checked local links across 19 Markdown files and verified both manifest icon dimensions.
- Vitest specs cover fresh storage, profile and entry persistence after closing/reopening, ordering, category normalization, stale edit prevention, cascades and rollback. Playwright specs cover the production manifest, offline close/reopen/read/create/edit/delete, request observation, and a mobile profile and rich entry flow. These specifications are authored and remain unexecuted here.

## Reproduction when dependencies are available

Run `npm install`, commit the resulting lockfile after verification, then run `npm test`, `npm run build`, `npx playwright install chromium` and `npm run test:e2e`. Capture actual output and manually check browser install UI if available. Local use of `npm run preview` exercises the production service worker at a trustworthy loopback origin. No Vercel deployment was performed in Build Milestone 1.

## Windows build troubleshooting

After the owner installed dependencies, `npm run typecheck` passed. Direct load probes confirmed Windows Application Control blocked the native Rollup module, while Tailwind Oxide, Lightning CSS and esbuild loaded. Both `npm test` and `npm run build` reproduced the Rollup failure. Added a root npm alias and override for Rollup's platform-independent Node build at the same version. A plain npm install reported up to date but retained the native Rollup tarball in the lockfile. The explicit alias install attempted to resolve the replacement and stopped at registry DNS. Lockfile refresh and runtime verification remain pending. [Rollup migration guide](https://rollupjs.org/migration/#general-changes)

## Remaining scope boundary

### Preview port and teardown follow-up

The suite previously launched an npm preview subprocess on fixed port 4173. A busy port blocked startup, and a Windows run hung during subprocess teardown. The Playwright worker now starts Vite preview in-process, uses an OS-selected loopback port by default, and closes the server in its fixture teardown. The explicit port override remains supported. `npm run test:e2e` built the production PWA, passed both browser scenarios and exited with code 0. A separate browser run with port 4173 occupied also passed both scenarios and exited with code 0.

### Browser verification follow-up

The installed Rollup package resolved to `@rollup/wasm-node`. `npm test` exited successfully with 8 cases. `npm run test:e2e` built the production bundle and generated its service worker. Windows rejected Playwright's downloaded browser in the owner run and the installed Edge trial did not launch in this workspace. Installed Chrome launched and exposed two separate issues. Workbox needed `clientsClaim` for the first active worker to control the open tab, and the mobile spec needed a role-based category locator and a wait for the saved entry before reloading. With these changes, `npm exec -- playwright test --global-timeout=60000` on port 4189 reported both scenarios passing (1.7s and 851ms). No successful process exit was observed after those case results.

Milestone 2 owns calendar, richer discovery, analytics and skill journeys/map. Milestone 3 owns encrypted backups, restore, selective summaries and sharing. Current local records are subject to normal browser-origin storage and are not encrypted by CareerDiary.
