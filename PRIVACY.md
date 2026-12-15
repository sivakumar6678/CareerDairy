# Privacy and data ownership

CareerDiary processes the entries, notes, career profile, goals, skills, evidence and relationships you choose to record, plus its local settings. There is no account, diary backend, telemetry or external AI processing. Searches and analytics run locally. Opening an evidence link deliberately navigates to another site.

Records live in origin-scoped IndexedDB in your browser profile. **CareerDiary does not encrypt live IndexedDB.** Anyone with sufficient browser or device access may be able to read it. After an online setup, the service worker stores the application shell and static assets for offline use. Asset requests can reach the host; a host may see ordinary connection and request metadata. A future deployment must be assessed on its actual hosting configuration. The app bundles its dependencies and does not load external fonts or scripts in normal use.

Backups are local encrypted files. A full backup can contain private content. Passwords and keys are not persisted by the app. Separate sharing is user-directed and generated summaries omit private reflections, evidence notes, profile information and internal identifiers. Review edited text before sharing. Exported files and recipient copies are under your control or their holder’s control.

Deleting all local data removes diary data and preferences, leaves built-in categories and an opaque workspace marker, and invalidates stale open drafts. It cannot recall copies or guarantee physical erasure. Clearing site data, losing the device, browser eviction or deleting the browser profile can permanently remove access without a usable backup. A browser persistence grant is not a replacement for a backup.

Live-store encryption, device sync and accounts are outside the current implementation. See the [user guide](docs/user-guide.md), [archive design](docs/build/data-ownership.md) and [Security](SECURITY.md).
