# User guide

## Start and protect your workspace

Run the app from the [README](../README.md). Create a local profile or skip onboarding, then open **Journal**. The diary starts empty. A workspace belongs to the same browser profile and app origin (scheme, host and port). Use **Backup & restore** to make an encrypted copy and keep the passphrase separately. Move between origins with a backup and restore.

## Capture and explore

| Area | How to use it |
| --- | --- |
| Journal | Choose **New entry** and enter a title and date. Choose an existing category or create a custom one using the entry form. Expand optional contribution, skills and evidence to add learning minutes, outcome, skill tags and either an evidence URL or note. Private notes remain part of the local entry |
| Edit or delete | Open an entry in the chronological timeline and select **Edit entry** or **Delete**. Confirm deletion or cancel to keep the entry. Deleting an entry removes its dependent links and goal references. Use **Show more journal entries** to reach older entries |
| Calendar | Change the month and select a date. Use arrow keys to move through days, or choose a date from the yearly heatmap. Start a new entry for the selected day |
| Growth | Choose a reporting period to inspect activity, learning time, streaks, skills and goals. Time counts only entries classified as Learning. The [metric definitions](build/career-intelligence.md) explain how each total is computed |
| Skills | Create or group skills, rename a skill, and associate a journal record. Choose a declared progression stage. Demonstrated requires linked evidence. Open source records through the journey |
| Knowledge map | Choose a focus and optional category filter. Use the labeled list and controls to navigate without the SVG. Create explicit journal relationships in the map workspace, or connect records via shared skill assignments and goal links |
| Goals | Create a short- or long-term goal with a target date, milestones and optional journal/skill associations. Check off milestones to progress toward completion |
| Search | Search across journal text, categories, skills and evidence. Filter by dates or category/skill as relevant. Results open locally |
| Wrapped | Choose the current week, month or year. Review counts and the previous full-period comparison. Use the sharing action to review the summary before export |

Custom categories are created as part of entry editing. Skill associations and progression are managed through **Skills**. Links you explicitly open can go to external sites.

## Share a professional summary

Open **Share**, select records and goals, choose a resume, STAR, interview, portfolio or other available template, and enable only the allowed fields you intend to share. Choose evidence links individually. Generated content omits private reflections, evidence notes and profile details. Edit the resulting draft, read the exact output preview and copy or download in text, Markdown, JSON or printable HTML. If the selection changes, regenerate and review. If clipboard access is blocked, download instead.

## Recover data

1. Open **Backup & restore**. For a full backup choose **Full workspace**. For a selective one choose a positive filter or records. Inspect the preview, set and confirm a passphrase, and download.
2. To recover, open the destination workspace and choose the encrypted file. Enter the passphrase, unlock and inspect the preview before enabling the confirmation.
3. On conflicts, keep the current record, use the imported version, or skip the incoming row and its dependencies. An evidence record already owned by another entry is blocked. A stale preview must be refreshed if the workspace has changed.
4. Apply; confirm the report and spot-check entries and relationships. To test a backup safely, restore into a fresh browser profile on the same app origin.

Wrong passphrases and damaged archives can produce the same message. Verify that you chose the right file and password, or use a known-good archive. CareerDiary cannot recover a forgotten passphrase. See [archive limits](build/data-ownership.md).

## Install, work offline, or erase

Use the production preview in the README or a future stable HTTPS deployment. Visit online first and wait for **Ready offline**. Use the app or browser install action if the browser offers it. Try disconnecting and reloading the same origin and browser profile. Start updates from Journal after closing its editor. If offline setup remains pending, return online on the same origin and retry before depending on offline access.

Use **Data & privacy** to inspect storage estimates, request persistence, configure reminders or delete all local data. Read the prompt and type `DELETE MY DIARY` only when you intend to erase the workspace. This also invalidates prepared operations in other open app tabs. Downloaded or shared copies stay wherever you put them.

If entries seem absent, check the profile, port and origin before importing or clearing anything. If storage was cleared or evicted, restore a usable backup. If a schema upgrade asks you to reload, close stale tabs and reopen the current app. Physical mobile and wider browser verification remain listed in the [release gates](review/release-readiness.md).
