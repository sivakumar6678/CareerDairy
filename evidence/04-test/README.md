# Codex evidence — Stage 04 Test

Owner authorized formal Test after Build Milestone 3. No formal Stage 05 Review or deployment began.

## Execution and decisions

- Codex read the approved requirements and acceptance gates, inspected the source and tests, captured an unmodified baseline, reproduced uncovered failures, edited targeted code and regression tests, and reran the suite against production preview.
- Prompt instruction was to verify all three milestones and produce release evidence. We chose real Chromium offline/recovery flows, response headers equivalent to the configured static-host policy, independent IndexedDB fixtures, and labeled repeatable performance workloads.
- Exact runtime model and reasoning effort were not visible in the session settings. No explicit model or effort selection occurred during this stage.
- Product fixes and test code are in `78f2a16` in the writable companion checkout, descended from Build commit `f777661`. The project checkout preserves its original Git history and updated working files.
- All entries and passwords used by tests were fictional. The evidence files contain aggregate timings and screenshots of synthetic records. No private diaries, archive passwords, credentials or keys were committed.

## Evidence index

| Artifact | What it shows |
| --- | --- |
| [Strategy](../../docs/test/strategy.md) | Commands, methodology and gates |
| [Traceability](../../docs/test/requirements-traceability.md) | Product requirements, checks and release statuses |
| [Test report](../../docs/test/report.md) | Baseline and final results, security, accessibility and coverage restrictions |
| [Defects](../../docs/test/defect-register.md) | Reproductions, root causes, fixes and regressions |
| [Readiness](../../docs/test/release-readiness.md) | Review decision and production release hold |
| [Baseline measurements](performance-baseline.json) / [Final measurements](performance.json) | Observed browser and IndexedDB timings |
| [Calendar screenshot](calendar-390.png) / [Growth screenshot](growth-1366.png) | Chromium captures at 390 px and 1366 px with synthetic data |

Reproduction before fixes: seven new cases exposed two real product failures (unscoped selective backup and map entity ID collisions) and one test expectation issue (category ordering). The original 26 tests and four browser cases passed before any changes. Benchmark found excessive timeline render time at 2,000 entries and a timeout at 10,000. Screenshot inspection also exposed the singular streak-unit copy issue. Later regressions confirmed fixed behavior and exact one-day labels. No failing requirement was removed from the suite to obtain a pass.
