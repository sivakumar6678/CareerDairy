# Delivery, tests and release

## Acceptance matrix

| Requirements | Blocking checks before release | Evidence |
| --- | --- | --- |
| F01–F03, N03 | Skip onboarding, edit profile, cover all built-in categories and a custom one. Save, edit and delete across restart. Calendar and timeline agree under combined filters. Navigate core flows by keyboard at small and desktop widths. Show required-field and write failures | Vitest for date, search and validation plus Playwright and keyboard walkthrough |
| F04–F06, N04 | Seed known dates, minutes, skills and links. Assert exact totals and stable ordering, calendar dates and map caps, invalid edges rejected, text alternates reach the same items, edit/delete refreshes derivations. Record search and offline boot targets against the agreed fixture and device | Pure unit fixtures, integration tests and timed smoke |
| F07, N01 | Seed private sentinel values. Check preview and exported text match exactly, sentinel fields and URLs never leak, no automatic URL requests occur, user selection survives filtering. Exercise stale preview and clipboard-denied fallback | Browser tests plus request and payload inspection on the running production app |
| F08, N05 | After online readiness disable network, reload/relaunch, open core routes, edit, search, share and back up/restore. Test install guidance, update deferral while editing and data preservation through update. Verify production base path and HTTPS | Playwright production build, desktop and Android manual smoke, supplemental Firefox and Safari/iOS checks when available |
| F09, N02 | Round-trip fixtures into a clean profile with graph relationships intact. Reimport reports zero inserts. Verify malformed/oversized files, wrong password, bad versions, corrupt ciphertext, collisions, quota failure and interrupted commit preserve existing DB. A concurrent change invalidates stale preview | Vitest crypto/contract cases, Dexie transactional integration, actual IndexedDB/worker tests in Playwright |
| N01, N06 | Audit host headers, scripts, asset/cache scope, no content egress, type/lint/test gate, lockfile and reproducible clean build. Verify past schema migration, blocked upgrade and rollback procedure | CI output and release checklist |

Test strategy: Vitest for deterministic domain calculations, relationship and share contracts, crypto with real Web Crypto, plus Dexie integration using fake-indexeddb. Real browser runs are authoritative for IndexedDB transactions under browser conditions, storage errors, PWA updates, permissions and network behavior. Test hostile imported strings via validation, safe rendering and link policy. Test storage initialization errors, empty and one-entry states, leap day, route reloads, multiple tabs, phone layouts, reduced motion and expiry of an install opportunity. Use synthetic records only. Keep CI fast with the full Chromium suite on pull requests and a manual supplemental browser matrix before release. Capture environment, commands, observed outcomes and reproducible fixtures in evidence. This stage defines checks and does not execute product tests.

## One-month milestone and gates

Days are relative to the workshop window and must be reconciled once the owner's workshop date is known. Understand and Plan have their own evidence. If less time remains, reduce enhancements and visual complexity, then report any uncovered required capability.

| Order | Target | Work and completion criteria |
| --- | --- | --- |
| M1 Build foundation | Days 1–6 | Establish TypeScript/PWA production shell, stable origin and hash routes. Implement profile, schema/repository and create/edit/delete plus timeline for a fictional entry. Prove cache-ready offline cold reopen without data loss and add initial storage/browser checks. Record real commits and Codex usage |
| M2 Career record workflows | Days 7–12 | Add all category types, calendar, search, filters, evidence capture, skill journey, basic metrics and bounded map. Verify source navigation, derived counts and small-screen flows with synthetic data |
| M3 Ownership and sharing | Days 13–17 | Implement protected export, safe restore/merge, exact summary preview and share projection. Gate on recovery and privacy tests, including duplicate and failure paths |
| M4 Test and Review | Days 18–22 | Run release matrix against candidate, record failures and fixes, conduct a dedicated review of data integrity, worker lifecycle, privacy and accessibility. Re-run blocking tests after fixes. Keep separate Test and Review artifacts |
| M5 Document and Ship | Days 23–26 | Publish setup, how-to, data/backup limits, demo and evidence links. Release same tested artifact, tag code and smoke-test live offline setup, export and restore. Record release URL, SHA, limitations and screenshots with synthetic data |
| M6 Automate and submission buffer | Days 27–30 | Demonstrate real CI/Pages workflow runs and a reliable re-run path. Verify public repo, evidence and project links in a signed-out session. Prepare submission fields and allow owner to handle submission. Preserve time for fixes |

## Deployment and CI

Use a dedicated static HTTPS origin, no diary service. Evaluate a stable GitHub Pages hostname and repo base or a static host with configurable headers. Use one release origin before collecting real data. Set Vite base, relative start URL and manifest/worker scope consistently. A demo route should use a separate disposable profile or synthetic fixture with explicit consent if it writes local data. Do not seed fake content into the default diary.

Pull-request workflow: read-only permissions, pinned actions and supported Node version, frozen install with lockfile, typecheck, lint, Vitest, production build and Playwright. Retain sanitized failure artifacts and avoid secrets in PR jobs. Release workflow: reuse validated build artifact, serialize deploys, restrict deploy permissions to the deployment job, publish from tested main/tag with approval or explicit manual trigger, and run a live smoke check. Where a public release is available, tag a version with release notes and clear setup or a static artifact that runs via an HTTP server. Restore the prior static bundle only if it is compatible with existing IndexedDB schema. Otherwise use a forward fix and document recovery.

## Competition submission and evidence

The official challenge page and form specify an individual, new project, eight stages, public repo with source/tests/AGENTS.md/commit history, Codex Evidence Pack and a live URL or runnable release with setup instructions. The deadline is one month from the workshop date. The actual date for this project is pending. No submission has been made. [Official challenge](https://www.geeksforgeeks.org/build-with-codex-access-code#challenge) · [Official form](https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform)

| Rubric | Points | Planned proof |
| --- | ---: | --- |
| Lifecycle Coverage and Depth | 30 | Dated indexed artifacts from each stage, showing decisions, outcomes and changes |
| Codex Capability Use and Fit | 25 | Real task records with capability choice, observable inputs, artifacts and handoff or correction |
| Model and Reasoning-Effort Discipline | 20 | Actual model and effort only if visible, a concise task-fit rationale for explicit selections, and evidence for changes made along the way |
| Working Result and Engineering Craft | 15 | Public runnable result, source/tests/commit links and demonstrated offline/privacy/recovery checks |
| Problem Worth Solving and Originality | 10 | Competitive overlap and candidate gap, clear workflow demo and genuine feedback if available |

Use actual Git and workflow references. Keep lifecycle coverage evidence in chronological order even when an implementation milestone uses checks or automation during Build. Use the final Automate record to demonstrate a real workflow run and ownership.
