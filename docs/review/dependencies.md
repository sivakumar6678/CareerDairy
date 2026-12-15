# Stage 05 dependency review

Installed direct production dependencies were React and React DOM 19.3.1 (MIT), Dexie 4.4.7 (Apache-2.0), and Lucide React 0.468.0 (ISC). The production graph includes Scheduler 0.28.0 (MIT). Source references justify these direct packages. Build and test dependencies are separate. Rollup's WebAssembly alias addresses the verified Windows native-load issue. The reviewed lockfile contained zero non-npm-registry resolution URLs. ESLint and a formatter are not configured.

The first audit failed DNS. After reconnecting, the original production audit reported zero vulnerabilities and the full audit reported two critical and five moderate findings. The critical findings were in development-only Tinypool through Vitest. Registry metadata showed Vitest 5.1.2 supports Vite 7 and Node 24. Commit `7e48d52` pins that version and updates the lockfile. Tinypool disappeared from the installed tree. A clean locked install succeeded in a disposable directory.

The final production-only audit reported **zero**. The full audit reported **four moderate** findings in glob and minimatch through the Workbox build chain, with zero high or critical findings. The audit tool proposed downgrading the PWA plugin through a forced breaking change. Review retained the verified worker toolchain. Until compatible patched versions are verified, keep build inputs trusted and avoid running build scripts against untrusted source trees.

A tracked-tree filename and pattern scan found no tracked archive files or matches for the tested private-key headers, long GitHub tokens and AWS access-key IDs. This was a bounded scan.
