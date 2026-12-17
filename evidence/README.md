# Lifecycle evidence

| Stage | Evidence to retain | Status |
| --- | --- | --- |
| Understand | Source-backed discovery, open questions, candidate decisions and workspace validation | [Session record](understand/session.md) |
| Plan | Approved scope, alternatives, decision records, threat model and acceptance criteria | [Session record](plan/session.md) · [Stage 02 artifacts](../docs/plan/README.md) |
| Build | Dated Codex task records, attributable changes and build artifacts | [Milestone 1 session](build/milestone-1.md), [Milestone 2 session](build/milestone-2.md), [Milestone 3 session](build/milestone-3.md) |
| Test | Exact commands, environment, cases and outcomes, including failures | [Stage 04 evidence](04-test/README.md) |
| Review | Review findings, disposition and follow-up verification | [Stage 05 evidence](05-review/README.md) |
| Document | Source-aligned guides, submission preparation and validation | [Stage 06 evidence](06-document/README.md) |
| Ship | Release reference, synthetic demo, smoke checks and known limits | Pending |
| Automate | Workflow definition, trigger, real run reference and outcome | Pending |

[Enhancement E0](enhancements/e0/README.md) records the post-Document audit, local preview captures and planning baseline before Ship. [Enhancement E1](enhancements/e1/README.md) records the approved scope, implementation, local verification and before-and-after captures.

Use one folder named for each stage when it has evidence. Give sessions a date, purpose, Codex surface, exact model and reasoning effort if visible, requested task, observable actions, outputs and validation. Note practical reasons for model choices when a choice was actually made. Use commit or run references when available. Preserve decisions as concise rationale rather than private reasoning. Keep participant data, real diary content and secrets outside committed evidence. Use synthetic examples and redacted captures for judging.

## Capability usage

| Capability used | Engineering purpose | Evidence |
| --- | --- | --- |
| Source research and synthesis | Describe adjacent products and identify open discovery questions | [Understand session](understand/session.md) |
| Requirements and design analysis | Record scope, architecture and acceptance decisions | [Plan session](plan/session.md) |
| Workspace inspection, editing and terminal execution | Implement local persistence, growth and ownership workflows | [Build milestone 3](build/milestone-3.md) and preceding milestone records above |
| Automated test authoring and execution | Exercise production browser flows and persistence rules with fictional records | [Test evidence](04-test/README.md) |
| Source review and regression checks | Review security boundaries, address defects and verify changes | [Review evidence](05-review/README.md) |
| Source-to-document verification and publication prep | Align guides with implementation, consolidate evidence and validate instructions | [Document evidence](06-document/README.md) |

## Model and reasoning effort

| Stage | Exact model | Exact reasoning effort and choice rationale |
| --- | --- | --- |
| Understand, Plan, Build, Test, Review | Unavailable in the retained records | Unavailable. Owner may supplement with original session records. |
| Document | Unavailable | Unavailable |
| Ship, Automate | Pending | Pending |

Stage records preserve task scopes or prompt excerpts where available. Exact historical chat transcripts, model choices and informal human validation remain unverified unless explicitly recorded.
