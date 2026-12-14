# Understand decisions and owner approvals

The table preserves the proposals at the Understand gate. The owner explicitly authorized Plan and provided the following decisions in the Stage 02 brief.

| Area | Owner decision |
| --- | --- |
| Audience and job | Start with final-year students and recent graduates. Support working professionals over time. The product records, explains, preserves and selectively shares professional journeys |
| Scope | Retain local profile, journal categories, timeline/calendar, search/filters, basic analytics and heatmap, source-linked skills, lightweight map, summaries, offline use and protected backup/restore with duplicate prevention |
| Distribution | Responsive installable PWA on static hosting |
| Privacy | No accounts, centralized diary storage, telemetry, runtime AI or device sync. Evaluate live storage encryption in Plan |
| Competition | Official challenge and form supplied. The workshop attendance date is pending |
| Research | No participant results provided. Recruitment and observed usability remain open |

The [Plan decision log](../plan/decisions.md) is current.

| Decision | Recommendation | Why it matters |
| --- | --- | --- |
| First audience and job | Final-year computing students and recent graduates with internship or project experience. Their first payoff is retrieving one evidence-backed interview story | Determines capture prompts, demo story and recruitment |
| Competition promise | Commit to offline capture, timeline/search, skill-to-evidence retrieval, selective summary and encrypted backup/restore. Defer graphs, advanced analytics, AI and sync | Protects the core loop and time for all eight stages |
| Distribution constraint | Provide the official brief or invite details and confirm whether judges need a hosted URL or can install a desktop app. Consider a browser/PWA first if a URL is mandatory, otherwise compare it with a durable desktop store during Plan | The offline startup and durability tradeoffs depend on this choice |
| Privacy promise | Approve no diary backend, accounts, analytics telemetry or remote content processing in the competition release. Approve export-only selective sharing. Decide whether encryption of the live store is a release requirement or a separate threat-model decision for Plan | Sets a testable trust boundary before architecture |
| Participant access | Confirm whether five target users are reachable. Treat formative metrics as pending if recruitment is unavailable | Prevents desk research from being presented as user validation |

At Understand, official submission details were still to be reconciled. The [delivery plan](../plan/delivery.md) records the official rules checked during Plan.
