# Implemented architecture

CareerDiary is a static React PWA. The hash router in `src/app/App.tsx` maps to feature views and observes one Dexie live snapshot. Repositories join local tables and apply transactional writes. Domain functions validate, filter and derive growth, calendar, map and sharing projections. Browser adapters handle Web Crypto, downloads and worker registration.

## Overall system

```mermaid
flowchart LR
  Host["Static host"] --> Cache["Workbox app cache"]
  Cache --> UI["React workspaces"]
  UI --> Domain["Domain rules"]
  UI --> Repo["Dexie repositories"]
  Repo --> Data["Local IndexedDB"]
```

Vite builds to `dist`. [Vercel configuration](../vercel.json) specifies proposed static-host headers. A stable HTTPS origin is required for the intended release. Chrome preview verifies local behavior; actual host, device and browser checks remain open.

## Experience and capture

The shell groups the existing hash routes and adds Home and Templates and drafts. The fixed mobile bar leads to Home, Diary and Capture directly and opens a native dialog for the other workspaces. Planner is labeled as planned. Theme preferences are read before the React tree renders. CSS resolves the system preference and chart colors at the document level.

A single journal editor supports quick and detailed modes. Built-in templates map prompts to existing journal fields. Custom templates seed the same input object. Draft autosave writes to a separate Dexie table and the capture transaction uses the draft ID as its stable entry key. Journal views subscribe to completed records only. Draft conversion writes the entry and its associations and removes the draft in the same transaction.

## Entry creation

```mermaid
sequenceDiagram
  participant E as Editor
  participant R as Journal repository
  participant D as IndexedDB
  E->>R: Submit form and expected revision
  R->>R: Validate form and date
  R->>D: Write entry and associations atomically
  D-->>R: Commit or abort
  R-->>E: Refresh snapshot or show error
```

Revisions protect stale edits and erasure invalidates retained ownership operations. `JournalError` gives actionable messages; other failures use a fallback. See [database schema](database.md).

## Growth

```mermaid
flowchart LR
  Joined["Live joined records"] --> Filter["Scope by date and controls"]
  Filter --> Rules["Counts, minutes and streaks"]
  Rules --> Views["Growth and Wrapped"]
```

Calendar uses date-only values. [Metric definitions](build/career-intelligence.md) explain learning time and goal progress.

## Knowledge relationships

```mermaid
erDiagram
  ENTRY }o--o{ SKILL : assigned
  ENTRY }o--o{ ENTRY : connected
  GOAL }o--o{ ENTRY : references
  GOAL }o--o{ SKILL : references
  ENTRY ||--o{ EVIDENCE : owns
```

The map displays entry, skill and goal vertices within a 24-node focus neighborhood and provides a list alternative. Inspect evidence through source entries.

## Backup

```mermaid
flowchart LR
  Read["Read consistent snapshot"] --> Scope["Select and preview"]
  Scope --> Key["Derive local key"]
  Key --> Seal["Authenticate and encrypt"]
  Seal --> File["Download encrypted envelope"]
```

Crypto runs outside write transactions. The sharing pipeline instead projects allowed fields into readable output, using the same serialization for preview, copy and download.

## Restore

```mermaid
flowchart TD
  File["Check envelope and size"] --> Open["Authenticate and decrypt"]
  Open --> Validate["Validate rows and relationships"]
  Validate --> Preview["Review conflicts and choices"]
  Preview --> Tx["Recheck source in transaction"]
  Tx --> Result["Commit or abort"]
```

The planner compares stable IDs and canonical names, protects evidence ownership and rejects unsafe relationships. See [archive format and bounds](build/data-ownership.md).

## Offline lifecycle

```mermaid
stateDiagram-v2
  [*] --> OnlineSetup
  OnlineSetup --> Controlled: precache and worker control
  Controlled --> OfflineUse: disconnect
  OfflineUse --> Controlled: reconnect
  Controlled --> WaitingUpdate: new worker
  WaitingUpdate --> Controlled: apply and reload after editor closes
```

Workbox precaches built assets and the navigation fallback, and cleans outdated caches. The UI checks for worker control before reporting readiness. Stage 05 verified update activation, reload and offline record preservation in Chrome. The diary stays in IndexedDB independently of asset caches.
