# Backup, sharing and data ownership

## Back up and restore

Open **Backup & restore**, choose Full workspace or Selected journal records, and prepare the preview. Full backups include profile, categories, entries, skills, evidence, links and goals. A selective backup combines category, skill, project, date and entry filters. The project filter includes the chosen project and its direct explicit links. Selective backups keep both endpoints of included links, omit the profile, and can include a linked goal if all of its dependencies are selected. Backup history and reminders are preferences local to the device and are excluded from recovery files.

The preview describes the precise snapshot that will be encrypted, including explicitly inspectable private material. Download with a unique password or passphrase. Download history can confirm that CareerDiary requested a download, while the browser and user control where and whether it was saved. The app cannot recover a forgotten password.

To restore, select the encrypted file, enter its password, review counts and individual changes, confirm, and apply. Existing data is the default for a conflict. **Use imported** updates that record. **Skip** excludes the incoming record and blocks dependent imported changes. New relationships to unchanged local records can be restored. Divergent retained entries conservatively block incoming attachments. Links blocked by an ambiguous match or an invalid final graph need a safe resolution before commit. One stale preview cannot overwrite later changes in another tab. Re-importing matching rows creates no copies.

## Encryption and import limits

The envelope is a JSON document with the CareerDiary magic and format version 1. It contains algorithm metadata, salt, IV and Base64 ciphertext/tag. The fixed-order metadata header is authenticated with AES-GCM. The encrypted payload contains the schema version, export date, backup ID and rows. The reader supports payload versions 1 and 2, with v1 upgraded in memory to include an empty goals collection. Unknown formats, unsupported versions, corrupted data and wrong passwords cause no database writes.

Web Crypto derives a non-extractable AES-256 key using PBKDF2-HMAC-SHA-256 with 600,000 iterations and a new 16-byte random salt. Each export has a freshly generated 12-byte random IV and a 128-bit authentication tag. OWASP provides the 600,000 work-factor reference for PBKDF2-HMAC-SHA-256. AES-GCM uses the standard 96-bit IV length. A Windows Node 24 sample of five derivations measured 73–77 ms, median 75 ms. Performance on a physical phone remains unmeasured. [OWASP work factors](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [AES-GCM parameters](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams)

Imports are limited to 16 MiB per encrypted file, 10 MiB decrypted, 10,000 entries and 50,000 total rows. The app validates algorithm parameters and encoding before key derivation, authenticates before reading payload fields, and checks identifiers, shapes and relationships before writing. It validates the combined workspace, rechecks preview state inside one IndexedDB transaction and rolls back failures. Existing Dexie v2 tables are reused. History and reminder settings are optional properties on the existing singleton.

## Share and Career Wrapped

Share uses a separate allowlisted projection. Select professional entries, goals and approved fields. Evidence links require explicit per-item selection. Generated content excludes private reflections, supporting notes, profile details and internal identifiers. Resume, project, skills, interview, STAR and portfolio templates use recorded facts; missing STAR facts are marked as editable prompts. Goal milestone text is opt-in. Review and edit the draft, then inspect the exact export preview. The same bytes go to clipboard or download. Supported formats are text, escaped Markdown, JSON and static printable HTML. HTML escapes user text and disallows remote resources. Pasting extra text is the user's choice, so review it before sharing.

Career Wrapped applies the growth functions to this week, month or year and compares recorded activity with the preceding full period. Its draft contains aggregate counts and the most practiced skill labels. It can be reviewed and edited in the sharing workspace. Neither time nor frequency is a measure of proficiency.

## Security boundaries

Live IndexedDB is not encrypted by CareerDiary. The browser, OS, and their configured protections control access to local data. Malicious devices, scripts or privileged extensions with access to the active app can expose content. Backup encryption protects copies of the exported file, subject to password strength. Encryption cannot hide a file's existence or size. JavaScript cannot guarantee erased memory, although temporary password bytes and plaintext buffers are cleared where possible. No passwords, keys, or plaintext recovery files are persisted by CareerDiary.

The privacy center provides origin-wide storage estimates, an optional persistence request, and in-app backup reminders. The deletion control clears the diary, profile, goal data and user preferences in one transaction after typed confirmation. It resets default categories and retains an opaque reset marker to invalidate stale operations in other tabs. It cannot erase external files or guarantee physical erasure in the browser's storage engine. Backups and already-shared content remain outside the app's control.
