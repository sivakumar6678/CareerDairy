import type { JournalRepository } from '../../data/journal-db'
import type { JournalEntry } from '../../domain/journal'

export type Snapshot = Awaited<ReturnType<JournalRepository['snapshot']>>
export type OpenRecord = (item: JournalEntry) => void
