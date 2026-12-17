import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, expect, it } from 'vitest'
import { BackupRepository } from '../src/data/backup-repository'
import { initialCategories, JournalDb, JournalRepository } from '../src/data/journal-db'
import { selectBackup, validatePayload } from '../src/domain/backup-model'
import { builtInTemplates, templateInput, type Template } from '../src/domain/capture'
import { blankRange, growth } from '../src/domain/growth'
import { entryDefaults } from '../src/domain/journal'
import { planRestore } from '../src/domain/restore'
import { decryptBackup, encryptBackup, inspectEnvelope } from '../src/platform/backup-crypto'

const names = new Set<string>()
const name = () => {
  const value = 'e1-' + crypto.randomUUID()
  names.add(value)
  return value
}
const day = '2026-12-15'
const template: Template = { id: 'fictional-template', label: 'Workshop', nameKey: '', categoryId: 'learning',
  contribution: 'Practice using the keyboard', outcome: '', favorite: true }
const full = { full: true, category: '', skill: '', project: '', from: '', to: '', entries: [] }
function workspace(db = new JournalDb(name())) {
  return { db, journal: new JournalRepository(db), backup: new BackupRepository(db) }
}
afterEach(async () => {
  for (const value of names) await Dexie.delete(value)
  names.clear()
})

it('upgrades an actual v2 database without rewriting journal or category records', async () => {
  const database = name()
  const v2 = new Dexie(database)
  v2.version(2).stores({
    profiles: 'id', categories: 'id,&nameKey', entries: 'id,occurredOn,categoryId,[categoryId+occurredOn]',
    skills: 'id,&nameKey', entrySkills: '[entryId+skillId],entryId,skillId', evidence: 'id,entryId',
    entryLinks: '[fromId+kind+toId],fromId,toId', settings: 'id', goals: 'id,target',
  })
  const record = { id: 'fictional-entry', title: 'Existing fictional learning', categoryId: 'learning', occurredOn: day,
    durationMinutes: 45, contribution: '', outcome: '', privateReflection: '', revision: 4,
    createdAt: day + 'T10:00:00.000Z', updatedAt: day + 'T11:00:00.000Z' }
  await v2.table('categories').bulkAdd(initialCategories)
  await v2.table('entries').add(record)
  v2.close()

  const { db, journal } = workspace(new JournalDb(database))
  expect((await journal.snapshot()).journal[0].entry).toEqual(record)
  expect(db.verno).toBe(3)
  expect(await journal.captureLibrary()).toEqual({ drafts: [], templates: [] })
  db.close()
})

it('keeps drafts outside metrics and converts repeated submissions once', async () => {
  const { db, journal, backup } = workspace()
  const input = { ...entryDefaults(undefined, day), title: 'Fictional workshop', duration: '30' }
  await journal.saveDraft('fictional-draft', input)
  const before = await journal.snapshot()
  expect(growth(before.journal, before.goals, blankRange, day).time).toBe(0)
  expect((await journal.captureLibrary()).drafts[0].input).toEqual(input)
  const capture = { id: 'fictional-draft' }
  await expect(journal.saveEntry({ ...input, title: '' }, undefined, capture)).rejects.toThrow()
  expect(await db.drafts.count()).toBe(1)
  expect(await Promise.all([journal.saveEntry(input, undefined, capture), journal.saveEntry(input, undefined, capture)])).toEqual([capture.id, capture.id])
  expect(await db.entries.count()).toBe(1)
  expect(await db.drafts.count()).toBe(0)
  await expect(journal.saveDraft(capture.id, input)).rejects.toThrow('completed')
  await backup.clearWorkspace()
  await expect(journal.saveDraft(capture.id, input)).rejects.toThrow('cleared')
  db.close()
})

it('validates reusable templates and restores drafts and templates from authenticated archives', async () => {
  const { db, backup, journal } = workspace()
  expect(builtInTemplates).toHaveLength(11)
  await expect(journal.saveTemplate({ ...template, label: '   ' })).rejects.toThrow('Template name')
  await expect(journal.saveTemplate({ ...template, categoryId: 'missing' })).rejects.toThrow('category')
  await journal.saveTemplate(template)
  await expect(journal.saveTemplate({ ...template, id: 'duplicate-id', label: ' workshop ' })).rejects.toThrow('already exists')
  const saved = (await db.templates.toArray())[0]
  const input = { ...templateInput(saved, true), occurredOn: day }
  expect(input.contribution).toBe(template.contribution)
  await journal.saveDraft('pending', { ...input, privateReflection: 'Fictional private draft' })
  await journal.saveEntry({ ...input, title: 'Completed fictional activity' })
  const payload = selectBackup(await backup.snapshot(), full)
  const password = 'fictional-recovery-' + crypto.randomUUID()
  const envelope = await encryptBackup(payload, password)
  expect(envelope).not.toContain('Fictional private draft')
  const recovered = await decryptBackup(inspectEnvelope(envelope), password)
  const clean = workspace()
  await clean.backup.restore(recovered, {}, planRestore(await clean.backup.snapshot(), recovered).source)
  const restored = await clean.backup.snapshot()
  expect(restored.templates).toEqual(payload.templates)
  expect(restored.drafts).toEqual(payload.drafts)
  expect(restored.entries).toEqual(payload.entries)
  const selective = selectBackup(restored, { ...full, full: false, category: 'learning' })
  expect(selective.drafts).toEqual([])
  expect(selective.templates).toEqual([])

  const { drafts: _drafts, templates: _templates, ...legacy } = payload
  const old = validatePayload({ ...legacy, schemaVersion: 2 })
  expect((await decryptBackup(inspectEnvelope(await encryptBackup(old, password)), password)).schemaVersion).toBe(2)
  await clean.backup.restore(old, {}, planRestore(restored, old).source)
  expect((await clean.backup.snapshot()).drafts).toEqual(payload.drafts)
  await clean.backup.clearWorkspace()
  expect(await clean.journal.captureLibrary()).toEqual({ drafts: [], templates: [] })
  expect(await clean.db.entries.count()).toBe(0)
  db.close()
  clean.db.close()
})
