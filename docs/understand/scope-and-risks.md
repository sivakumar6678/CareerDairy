# Proposed competition scope and risks

This is the Understand-stage proposal. The owner subsequently approved the PWA and expanded the required features to include a calendar, basic growth analytics and a lightweight map. See the [current PRD](../plan/prd.md) for release priorities.

## Feature priorities

| Priority | Feature | Why |
| --- | --- | --- |
| Essential | One-device journal with dated entries, type, title, editable tags, optional facts/outcome, private reflection, and optional evidence links or notes | Covers learning, projects, work, exams, interviews, achievements, setbacks and goals with one capture flow |
| Essential | Timeline with search, type and skill filters | Makes a growing diary retrievable |
| Essential | Skill detail showing its chronological source entries and user-added evidence | Delivers the core value without proficiency scores or automated claims |
| Essential | Local summary composed from selected facts, with preview, explicit inclusion of links and copy/export | Demonstrates a useful deliverable while preserving the private boundary |
| Essential | User-initiated, passphrase-protected portable backup and validated restore from a fresh installation or profile | Demonstrates ownership and recovery. Design the format and key handling in Plan |
| Optional if core passes | Descriptive analytics such as activity by month or applied-skill entries | Useful if users act on the counts. Counts describe logged activity |
| Optional if core passes | Small project–entry–skill relationship view | Consider only if feedback shows a retrieval task that filtered lists handle poorly |
| Later | Full knowledge graph, attached files, advanced analytics, AI-assisted summaries, dedicated goals and exam modules | Adds implementation and consent surface with unproven demo value |
| Later | Up to three paired devices with no central diary storage | Requires an explicit sync design and threat model |

## Technical feasibility questions

- A browser/PWA candidate may make judging and distribution easier, but offline use starts after first successful setup. Storage persistence and eviction depend on browser behavior, and users can clear site data. An origin change can make the prior store unavailable to the app. A desktop candidate can use a durable user-owned file but makes installation, distribution and capture on a phone harder. Keep the platform open until the owner confirms judging constraints and desired devices. [MDN storage and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- A protected backup and primary storage at rest are separate decisions. A passphrase protects an exported archive under its design assumptions. Shared OS accounts, an unlocked device, malicious extensions or a compromised device can expose local content. Decide whether primary storage encryption is needed for the first release and state the supported threat model.
- Restore needs format versioning, authenticated integrity, input limits, validation before write and safe behavior when the destination already contains data. An empty destination is the proposed initial restore path. Wrong passphrases, tampered files and interrupted imports need explicit verification later.
- Sharing and backups serve different audiences. Make sharing opt-in per entry and per sensitive field. Private reflection, raw URLs and personal details can leak through previews, copied text, metadata, automatic URL fetching, crash logs or telemetry. Propose local rendering without network lookups and separately gate sensitive fields. Copies delivered to recipients cannot be revoked.
- Evidence links can expire or point to employer-only material. Use references and context where appropriate, label source types and avoid claiming independent verification. A reported quantity must trace to recorded input. Missing results should remain missing.
- Sync without centralized diary storage still requires a design for peer identity, key exchange, conflicts, deletions, offline peers, reenrollment, lost-device revocation and any relay metadata. A three-device cap does not resolve those risks. There is no sync commitment for the competition build.
- Habit and cold start are product risks. Try one real project with a few backfilled events and watch whether people return after a new event. A synthetic demo can show behavior but cannot prove retention.

## Proposed success criteria

| Criterion | Evidence to collect later |
| --- | --- |
| Useful recall | At least 4 of 5 target participants independently find one evidence-backed skill example and produce an appropriate shareable summary within three minutes in a small formative test |
| Quick capture | At least 4 of 5 save a representative entry in 60 seconds without facilitation, starting from the timeline |
| Privacy and offline behavior | After setup, create/edit/search, inspect a skill, generate share output and back up/restore with networking disabled. In a separate connected run, inspect app traffic for diary data and outbound content requests. Confirm private reflection and unselected evidence are absent from the explicit share output |
| Recovery | Restore representative entries and relationships into a clean environment. Wrong passphrase, corrupted backup and failed restore preserve existing data. Record checks and observed results |
| Competition readiness | A fictional, reproducible demo shows capture → evidence retrieval → preview and share → recovery. Evidence for all eight stages links to real outputs |

These are proposed acceptance thresholds with no observed results. Five people are suitable for formative feedback, with no statistical claim. Solo scope is a single reliable workflow plus privacy and recovery. Cut visual analytics and graph work first when time is tight.
