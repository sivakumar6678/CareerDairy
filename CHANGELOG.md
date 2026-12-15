# Changelog

## Unreleased

This log follows the local lifecycle history. No public version tag or release date is claimed.

### Features

- Offline journal, local profile, production PWA and transactional IndexedDB (milestone 1, `6bbf819`).
- Calendar, heatmap, growth, evidence-linked skills, knowledge map, goals and search (milestone 2, `a0889b4`).
- Encrypted archives, conflict-aware restore, Career Wrapped, selective export and workspace deletion (milestone 3, `82cb760`, `f777661`).

### Fixes and security

- Verified the Windows development and offline test path (`e98c656`).
- Blocked unscoped selective backup and cross-entity identifier collisions, and bounded initial timeline rendering (`78f2a16`).
- Invalidated stale operations after deletion, preserved evidence ownership during restore, and corrected worker activation and reload (`c8551c4`).
- Updated Vitest to remove the confirmed critical development dependency chain (`7e48d52`).

### Documentation

- Recorded test and review outcomes (`31a86e9`, `59006f7`).
- Stage 06 adds the user and architecture guides, schema reference, ownership and security policies, contribution instructions, demo, submission checklist and evidence index.
