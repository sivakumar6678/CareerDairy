import { initialCategories, type JournalDb } from './journal-db'
import { tables, validatePayload, type BackupPayload, type WorkspaceData, type WorkspaceRow } from '../domain/backup-model'
import { JournalError, type BackupHistoryItem, type Settings } from '../domain/journal'
import { actionCounts, planRestore, workspaceSignature, type Choices } from '../domain/restore'

function assertSameWorkspace(settings: Settings | undefined, expectedEpoch: string | undefined) {
  if (settings?.workspaceEpoch !== expectedEpoch) throw new JournalError('The diary was deleted after this operation started. Start again from the current workspace.')
}

export class BackupRepository {
  constructor(private readonly db: JournalDb) {}

  private async read(): Promise<WorkspaceData> {
    return Object.fromEntries(await Promise.all(tables.map(async table => [table, await this.db.table(table).toArray()]))) as unknown as WorkspaceData
  }

  async snapshot() {
    await this.db.ready()
    return this.db.transaction('r', [...tables], () => this.read())
  }

  async checkWorkspace(expectedEpoch?: string) {
    await this.db.ready()
    assertSameWorkspace(await this.db.settings.get('local'), expectedEpoch)
  }

  async restore(payload: BackupPayload, choices: Choices, expectedSource: string, expectedEpoch?: string) {
    const incoming = validatePayload(payload)
    await this.db.ready()
    return this.db.transaction('rw', [...tables, 'settings'], async () => {
      const settings = await this.db.settings.get('local')
      assertSameWorkspace(settings, expectedEpoch)
      const current = await this.read()
      if (workspaceSignature(current) !== expectedSource) throw new JournalError('The workspace changed after preview. Refresh the preview before restoring.')
      const plan = planRestore(current, incoming, choices)
      if (plan.error) throw new JournalError(plan.error)
      const affected = new Set<string>()
      const written = new Set<string>()
      for (const { table, row } of plan.writes) {
        await this.db.table<WorkspaceRow>(table).put(row)
        if (table === 'entries' && 'id' in row) written.add(row.id)
        if ('entryId' in row) affected.add(row.entryId)
      }
      await this.db.drafts.bulkDelete(plan.consumedDrafts)
      for (const id of affected) {
        if (!written.has(id)) await this.db.entries.where('id').equals(id).modify(row => { row.revision++ })
      }
      if (incoming.profiles.length) {
        await this.db.settings.put({ ...settings, id: 'local', welcomed: true })
      }
      return actionCounts(plan)
    })
  }

  async recordExport(item: BackupHistoryItem, expectedEpoch?: string) {
    await this.db.ready()
    await this.db.transaction('rw', this.db.settings, async () => {
      const current = await this.db.settings.get('local')
      assertSameWorkspace(current, expectedEpoch)
      await this.db.settings.put({ ...current, id: 'local', lastBackupAt: item.createdAt,
        backupHistory: [item, ...(current?.backupHistory ?? [])].slice(0, 30) })
    })
  }

  async reminders(days: number) {
    if (![0, 7, 14, 30, 90].includes(days)) throw new JournalError('Choose a supported reminder interval.')
    await this.db.ready()
    await this.db.transaction('rw', this.db.settings, async () => {
      const current = await this.db.settings.get('local')
      await this.db.settings.put({ ...current, id: 'local', backupReminderDays: days })
    })
  }

  async clearWorkspace() {
    const workspaceEpoch = crypto.randomUUID()
    await this.db.ready()
    await this.db.transaction('rw', [...tables, 'settings'], async () => {
      for (const table of [...tables, 'settings']) await this.db.table(table).clear()
      await this.db.categories.bulkAdd(initialCategories)
      await this.db.settings.add({ id: 'local', workspaceEpoch })
    })
  }
}
