# IndexedDB reference

The `CareerDiary` database uses Dexie **v3**. Keys are strings unless composite; `&` means a unique secondary index. Fields are strings unless marked otherwise; `?` means optional. Source definitions are in [journal.ts](../src/domain/journal.ts), [growth.ts](../src/domain/growth.ts) and [journal-db.ts](../src/data/journal-db.ts).

| Store | Primary key and indexes | Fields and purpose |
| --- | --- | --- |
| profiles | id | Singleton local; displayName, headline, careerStage, bio, createdAt, updatedAt |
| categories | id, &nameKey | label, normalized nameKey, builtIn boolean; referenced by entries |
| entries | id, occurredOn, categoryId, [categoryId+occurredOn] | title, occurredOn, categoryId, contribution, outcome, privateReflection, durationMinutes? number, createdAt, updatedAt, revision number, projectCompleted? boolean |
| skills | id, &nameKey | label, normalized nameKey, group? |
| entrySkills | [entryId+skillId], entryId, skillId | Entry and skill join; stage discovered, learning, practiced, applied or demonstrated |
| evidence | id, entryId | label, type reference/note, url?, note?, skillIds string array; owned by one entry |
| entryLinks | [fromId+kind+toId], fromId, toId | Explicit entry relation; kind supports or related |
| settings | id | Singleton local; welcomed? boolean, lastBackupAt?, backupHistory? array of (id, createdAt, schemaVersion number, entries number, scope full/selective), backupReminderDays? number, workspaceEpoch? |
| templates | id, &nameKey | Custom label, normalized nameKey, categoryId, default contribution and outcome, favorite boolean |
| drafts | id, updatedAt | Private unfinished EntryInput including any incomplete fields. The ID also identifies the resulting journal entry |
| goals | id, target | title, horizon short/long, target date, started boolean, steps array (id/title/done boolean), skillIds and entryIds string arrays, completedOn?, completionHistory string array, revision number |

IDs are generated UUIDs except built-in categories and singletons. Canonical names use NFKC, trimmed and collapsed whitespace, and lowercase. Record and target dates are Gregorian date-only values. Creation and update times are UTC instants. Optional text may be empty where supported, minutes are optional whole numbers from 1 to 1,440, and absent project completion is false. Entries permit 20 skills and 20 evidence items. Demonstrated progression requires evidence. URL references permit HTTP(S) without credentials. Goals allow 40 milestones. Fresh stores seed built-in categories; records and profile start empty.

Deleting an entry removes evidence, skill joins and explicit links, and clears goal references. Removing a skill assignment clears the evidence association while preserving the evidence. Goal deletion preserves its source entries. Full workspace erasure removes user rows and preferences, seeds default categories and rotates an opaque local marker. General category deletion is not implemented as a user action.

v1 introduced the core stores. v2 adds goals and seeds Certifications when no canonical match exists. Existing IDs and associations are preserved. Settings additions require no new schema version. v3 adds empty template and draft stores without rewriting v2 rows. Archive envelope version 1 accepts payload schemas 1, 2 and 3. Full v3 archives carry templates and drafts. Legacy archives omit both stores and merge without clearing local rows. Selective archives omit templates and drafts. Restore validates and rechecks the proposed merged graph before atomic writes. Theme preference, built-in template favorites and erase markers remain device-local. Custom template favorites travel with the template. Complete erasure covers all eleven stores before reseeding the built-in categories and erase marker.
