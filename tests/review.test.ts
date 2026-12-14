import 'fake-indexeddb/auto'
import { expect, test } from 'vitest'
import { JournalDb, JournalRepository } from '../src/data/journal-db'
import { BackupRepository } from '../src/data/backup-repository'
import { entryDefaults } from '../src/domain/journal'
import { selectBackup, validatePayload } from '../src/domain/backup-model'
import { planRestore } from '../src/domain/restore'

const full = { full: true, category: '', skill: '', project: '', from: '', to: '', entries: [] }

test('restore cannot move an existing evidence ID to a different parent', async () => {
  const db = new JournalDb('review-' + crypto.randomUUID())
  try {
    const journal = new JournalRepository(db)
    const backups = new BackupRepository(db)
    const first = await journal.saveEntry({ ...entryDefaults(), title: 'Fictional original parent', evidence: [{ label: 'Fictional evidence', url: '', note: 'Fixture' }] })
    const second = await journal.saveEntry({ ...entryDefaults(), title: 'Fictional other parent' })
    const local = await backups.snapshot()
    const proof = local.evidence[0]
    const payload = validatePayload(selectBackup({ ...local, evidence: [{ ...proof, entryId: second }] }, full))
    const plan = planRestore(local, payload, { ['evidence:' + proof.id]: 'import' })
    expect(plan.lines.find(line => line.table === 'evidence')?.action).toBe('blocked')
    const report = await backups.restore(payload, { ['evidence:' + proof.id]: 'import' }, plan.source)
    expect(report.blocked).toBe(1)
    expect(await db.evidence.get(proof.id)).toMatchObject({ id: proof.id, entryId: first })
  } finally { await db.delete() }
})

test('workspace deletion invalidates pending export and restore even if the rows are unchanged', async () => {
  const db = new JournalDb('review-epoch-' + crypto.randomUUID())
  try {
    const backups = new BackupRepository(db)
    const original = await backups.snapshot()
    const payload = selectBackup(original, full)
    const plan = planRestore(original, payload)
    await backups.clearWorkspace()
    expect((await backups.snapshot())).toEqual(original)
    await expect(backups.checkWorkspace()).rejects.toThrow('diary was deleted')
    await expect(backups.restore(payload, {}, plan.source)).rejects.toThrow('diary was deleted')
    await expect(backups.recordExport({ id: 'fixture', createdAt: payload.exportedAt, schemaVersion: 2, entries: 0, scope: 'full' })).rejects.toThrow('diary was deleted')
    expect((await db.settings.get('local'))?.backupHistory).toBeUndefined()
  } finally { await db.delete() }
})
