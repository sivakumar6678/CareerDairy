import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { BackupRepository } from '../src/data/backup-repository'
import { JournalDb, JournalRepository } from '../src/data/journal-db'
import { maxFileBytes, selectBackup, validatePayload, type BackupScope } from '../src/domain/backup-model'
import { planRestore } from '../src/domain/restore'
import { professionalDraft, serializeShare, wrapped } from '../src/domain/professional-share'
import { entryDefaults } from '../src/domain/journal'
import { decryptBackup, encryptBackup, inspectEnvelope } from '../src/platform/backup-crypto'

const dbs: JournalDb[] = []
const password = () => 'test-only-' + crypto.randomUUID()
const full: BackupScope = { full: true, category: '', skill: '', project: '', from: '', to: '', entries: [] }
const stamp = '2026-12-14T00:00:00.000Z'
function open() {
  const db = new JournalDb('ownership-' + crypto.randomUUID())
  dbs.push(db)
  return { db, journal: new JournalRepository(db), backup: new BackupRepository(db) }
}
afterEach(async () => { for (const db of dbs.splice(0)) await db.delete() })

async function seeded() {
  const source = open()
  await source.journal.saveProfile({ displayName: 'Private Fictional Name', headline: '', careerStage: '', bio: 'Private fictional biography' })
  const entry = await source.journal.saveEntry({ ...entryDefaults(), title: 'Fictional interface project', occurredOn: '2026-12-14',
    duration: '90', contribution: 'Built a keyboard navigation demo', outcome: 'Published a fictional example',
    privateReflection: 'reflection sentinel', skills: [{ label: 'Fictional UX', stage: 'practiced' }],
    evidence: [{ label: 'Public artifact', url: 'https://example.test/demo', note: 'evidence note sentinel' }],
  })
  const extra = await source.journal.saveEntry({ ...entryDefaults(), categoryId: 'projects', title: 'Fictional completed project', occurredOn: '2026-12-13', projectCompleted: true })
  await source.journal.setLink(entry, extra, 'supports')
  const skillId = (await source.db.skills.toArray())[0].id
  await source.journal.saveGoal({ title: 'Finish fictional practice', horizon: 'short', target: '2026-12-15', started: true,
    steps: [{ id: 'step', title: 'Make example', done: false }], skillIds: [skillId], entryIds: [entry] })
  return { ...source, entry, extra, skillId, payload: selectBackup(await source.backup.snapshot(), full, stamp) }
}

describe('backup security', () => {
  it('authenticates round trips and randomizes salt, IV and ciphertext', async () => {
    const { payload } = await seeded()
    const secret = password()
    const encoded = await encryptBackup(payload, secret)
    const first = inspectEnvelope(encoded)
    const second = inspectEnvelope(await encryptBackup(payload, secret))
    expect(first.header.salt).not.toEqual(second.header.salt)
    expect(first.header.iv).not.toEqual(second.header.iv)
    expect(first.ciphertext).not.toEqual(second.ciphertext)
    expect(encoded).not.toContain('reflection sentinel')
    expect(encoded).not.toContain(payload.exportedAt)
    expect(encoded).not.toContain(secret)
    expect(await decryptBackup(first, secret)).toEqual(validatePayload(payload))
  })

  it('rejects wrong passwords, modified ciphertext and authenticated-header tampering', async () => {
    const { payload } = await seeded()
    const secret = password()
    const encoded = await encryptBackup(payload, secret)
    await expect(decryptBackup(inspectEnvelope(encoded), password())).rejects.toThrow('incorrect')
    const corrupted = JSON.parse(encoded)
    corrupted.ciphertext = (corrupted.ciphertext[0] === 'A' ? 'B' : 'A') + corrupted.ciphertext.slice(1)
    await expect(decryptBackup(inspectEnvelope(JSON.stringify(corrupted)), secret)).rejects.toThrow('damaged')
    const changedHeader = JSON.parse(encoded)
    changedHeader.iv = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(12))))
    await expect(decryptBackup(inspectEnvelope(JSON.stringify(changedHeader)), secret)).rejects.toThrow('modified')
  })

  it('rejects malformed, unsupported and oversized files before key derivation', () => {
    expect(() => inspectEnvelope('invalid-json')).toThrow('valid CareerDiary')
    expect(() => inspectEnvelope('x'.repeat(maxFileBytes + 1))).toThrow('file limit')
    expect(() => inspectEnvelope(JSON.stringify({ magic: 'CareerDiaryBackup', version: 9 }))).toThrow('unsupported')
  })

  it('validates unsupported schemas, legacy migration, unknown keys, duplicates and dangling references', async () => {
    const { payload } = await seeded()
    const { goals: _goals, drafts: _drafts, templates: _templates, ...legacy } = payload
    expect(validatePayload({ ...legacy, schemaVersion: 1 })).toMatchObject({ schemaVersion: 2, goals: [] })
    expect(() => validatePayload({ ...payload, schemaVersion: 99 })).toThrow('unsupported')
    expect(() => validatePayload({ ...payload, unexpected: 42 })).toThrow('invalid')
    expect(() => validatePayload({ ...payload, entries: [...payload.entries, payload.entries[0]] })).toThrow('duplicate')
    expect(() => validatePayload({ ...payload, entries: [] })).toThrow('relationship')
    expect(() => validatePayload({ ...payload, evidence: [{ ...payload.evidence[0], url: 'javascript:alert(1)' }] })).toThrow('invalid')
  })
})

describe('atomic restore', () => {
  it('restores an entire workspace into a clean DB and repeats without duplicates', async () => {
    const { payload } = await seeded()
    const clean = open()
    const preview = planRestore(await clean.backup.snapshot(), payload)
    expect(preview.error).toBeUndefined()
    const report = await clean.backup.restore(payload, {}, preview.source)
    expect(report.add).toBe(8)
    const restored = await clean.backup.snapshot()
    expect(restored.entries).toHaveLength(2)
    expect(restored.profiles[0].displayName).toBe('Private Fictional Name')
    expect(restored.goals[0].entryIds).toEqual(payload.goals[0].entryIds)
    expect(restored.evidence).toEqual(payload.evidence)
    const again = await clean.backup.restore(payload, {}, planRestore(restored, payload).source)
    expect(again).toMatchObject({ add: 0, update: 0 })
  })

  it('backs up a selected entry and its dependencies without unrelated entries or private profile data', async () => {
    const { payload, entry } = await seeded()
    const selected = selectBackup(payload, { ...full, full: false, from: '2026-12-14', to: '2026-12-14', entries: [entry] }, stamp)
    expect(selected).toMatchObject({ profiles: [], entryLinks: [], goals: [] })
    expect(selected.entries.map(row => row.id)).toEqual([entry])
    expect(selected.skills).toHaveLength(1)
    expect(selected.evidence).toHaveLength(1)
    expect(validatePayload(selectBackup(payload, { ...full, full: false, entries: [entry], includeGoals: true }, stamp)).goals).toHaveLength(1)
    const target = open()
    await target.backup.restore(selected, {}, planRestore(await target.backup.snapshot(), selected).source)
    expect((await target.journal.snapshot()).journal).toHaveLength(1)
    expect((await target.backup.snapshot()).profiles).toEqual([])
  })

  it('keeps, explicitly skips, or replaces conflicting records without creating duplicates', async () => {
    const source = await seeded()
    const snapshot = await source.journal.snapshot()
    const prior = snapshot.journal.find(row => row.entry.id === source.entry)!
    await source.journal.saveEntry({ ...entryDefaults(prior), title: 'Locally edited' }, prior.entry)
    const picture = await source.backup.snapshot()
    const preview = planRestore(picture, source.payload)
    const conflict = preview.lines.find(row => row.table === 'entries' && row.conflict)!
    expect(conflict.action).toBe('keep')
    const skipped = await source.backup.restore(source.payload, { [conflict.key]: 'skip' }, preview.source)
    expect(skipped.skip).toBe(1)
    expect((await source.db.entries.get(source.entry))?.title).toBe('Locally edited')
    const replaced = await source.backup.restore(source.payload, { [conflict.key]: 'import' }, preview.source)
    expect(replaced.update).toBe(1)
    expect((await source.db.entries.get(source.entry))?.title).toBe(prior.entry.title)
  })

  it('blocks a stale preview and rolls back writes when a later IndexedDB write fails', async () => {
    const { payload } = await seeded()
    const target = open()
    const stale = planRestore(await target.backup.snapshot(), payload)
    const existing = await target.journal.saveEntry({ ...entryDefaults(), title: 'Existing sentinel' })
    await expect(target.backup.restore(payload, {}, stale.source)).rejects.toThrow('changed after preview')
    const fresh = planRestore(await target.backup.snapshot(), payload)
    target.db.evidence.hook('creating', () => { throw new Error('Forced write failure') })
    await expect(target.backup.restore(payload, {}, fresh.source)).rejects.toThrow('Forced write failure')
    const current = await target.backup.snapshot()
    expect(current.entries.map(row => row.id)).toEqual([existing])
    expect(current.profiles).toHaveLength(0)
    expect(current.skills).toHaveLength(0)
  })
})

describe('professional projection', () => {
  it('shares only selected fields and evidence and produces inert HTML/Markdown output', async () => {
    const { journal } = await seeded()
    const data = await journal.snapshot()
    const item = data.journal[0]
    const fields = { dates: false, contribution: true, outcome: true, skills: true, milestones: false }
    const star = professionalDraft([item], [], 'star', fields, new Set(), '2026-12-14')
    expect(star).toContain('Task: [Add your responsibility]')
    expect(star).toContain('Built a keyboard navigation demo')
    expect(star).not.toContain('example.test')
    const selected = professionalDraft([item], [], 'portfolio', fields, new Set(item.evidence.map(row => row.id)), '2026-12-14')
    expect(selected).toContain('https://example.test/demo')
    for (const secret of ['reflection sentinel', 'evidence note sentinel', 'Private Fictional Name', item.entry.id]) expect(selected).not.toContain(secret)
    expect(serializeShare('<img src=x onerror=alert(1)>', 'html').body).toContain('&lt;img')
    expect(serializeShare('![tracking](https://example.test)', 'md').body).not.toContain('![tracking]')
    expect(JSON.parse(serializeShare(selected, 'json').body)).toEqual({ summary: selected })
  })

  it('derives Wrapped totals and practice ranks from dated records using growth definitions', async () => {
    const { journal } = await seeded()
    const data = await journal.snapshot()
    const result = wrapped(data.journal, data.goals, '2026-12-14', 'month')
    expect(Object.fromEntries(result.metrics)).toMatchObject({ Activities: '2', 'Learning time': '1.5 h', 'Projects completed': '1', 'Active days': '2' })
    expect(result.top).toEqual([['Fictional UX', 1]])
    expect(result.text).not.toContain('reflection sentinel')
  })
});
