import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { JournalDb, JournalRepository } from '../src/data/journal-db'
import { entryDefaults, evidenceUrl, nameKey, validDay, validateEntry } from '../src/domain/journal'

describe('entry validation', () => {
  it('validates actual Gregorian date-only values', () => {
    expect(validDay('2024-02-29')).toBe(true)
    expect(validDay('2025-02-29')).toBe(false)
    expect(validDay('0000-01-01')).toBe(false)
    expect(validDay('2026-12-14T12:00:00Z')).toBe(false)
  })

  it('rejects invalid durations and duplicate normalized tags', () => {
    const input = { ...entryDefaults(), title: 'Fictional learning session' }
    expect(() => validateEntry({ ...input, duration: '1.5' })).toThrow('whole minutes')
    expect(() => validateEntry({ ...input, duration: '1441' })).toThrow('whole minutes')
    expect(() => validateEntry({ ...input, skills: [
      { label: ' Ｒｅａｃｔ ', stage: 'learning' }, { label: 'react', stage: 'applied' },
    ] })).toThrow('each skill tag once')
    expect(nameKey(' Data   Design ')).toBe('data design')
  })

  it('accepts a normal evidence URL and rejects unsafe schemes and credentials', () => {
    expect(evidenceUrl('https://example.test')).toBe('https://example.test/')
    expect(() => evidenceUrl('javascript:alert(1)')).toThrow('HTTP or HTTPS')
    expect(() => evidenceUrl('https://user:password@example.test')).toThrow('embedded credentials')
  })
})

describe('IndexedDB journal repository', () => {
  let db: JournalDb
  let repository: JournalRepository
  const input = { ...entryDefaults(), title: 'Fictional prototype', occurredOn: '2026-12-14' }

  beforeEach(() => {
    db = new JournalDb('Test-' + crypto.randomUUID())
    repository = new JournalRepository(db)
  })

  afterEach(async () => { await db.delete() })

  it('starts empty, seeds only built-in categories and persists profile and entries after closing', async () => {
    const start = await repository.snapshot()
    expect(start.categories).toHaveLength(10)
    expect(start.journal).toEqual([])
    expect(start.welcomed).toBe(false)
    await repository.saveProfile({ displayName: 'Fictional User', headline: '', careerStage: '', bio: '' })
    const id = await repository.saveEntry({ ...input, customCategory: ' Field Notes ', duration: '40',
      skills: [{ label: 'React', stage: 'applied' }],
      evidence: [{ label: 'Demo repository', url: 'https://example.test/demo', note: '' }],
    })
    db.close()
    const reopened = new JournalDb(db.name)
    try {
      const state = await new JournalRepository(reopened).snapshot()
      expect(state.profile?.displayName).toBe('Fictional User')
      expect(state.welcomed).toBe(true)
      expect(state.journal[0]).toMatchObject({
        entry: { id, durationMinutes: 40, revision: 1 },
        category: { label: 'Field Notes' },
        skills: [{ label: 'React', stage: 'applied' }],
        evidence: [{ url: 'https://example.test/demo' }],
      })
    } finally { reopened.close() }
  })

  it('skips onboarding without making a profile', async () => {
    await repository.finishWelcome()
    const state = await repository.snapshot()
    expect(state.welcomed).toBe(true)
    expect(state.profile).toBeUndefined()
  })

  it('sorts entries, reuses canonical categories and rejects stale edits and deletes', async () => {
    const first = await repository.saveEntry({ ...input, occurredOn: '2026-01-01', customCategory: 'Field Notes' })
    const second = await repository.saveEntry({ ...input, customCategory: ' field   notes ' })
    const state = await repository.snapshot()
    expect(state.journal.map(item => item.entry.id)).toEqual([second, first])
    expect(state.categories.filter(item => !item.builtIn)).toHaveLength(1)
    const stale = state.journal[0].entry
    await repository.saveEntry({ ...entryDefaults(state.journal[0]), title: 'Updated entry' }, stale)
    await expect(repository.saveEntry(input, stale)).rejects.toThrow('changed')
    await expect(repository.deleteEntry(stale)).rejects.toThrow('changed')
    expect((await repository.snapshot()).journal[0].entry.title).toBe('Updated entry')
  })

  it('removes related rows when deleting an entry', async () => {
    const first = await repository.saveEntry({ ...input, skills: [{ label: 'Research', stage: 'learning' }],
      evidence: [{ label: 'Notes', url: '', note: 'Fictional source' }],
    })
    const other = await repository.saveEntry(input)
    await db.entryLinks.bulkAdd([{ fromId: first, kind: 'supports', toId: other }, { fromId: other, kind: 'supports', toId: first }])
    await repository.deleteEntry({ id: first, revision: 1 })
    expect(await db.entries.get(first)).toBeUndefined()
    expect(await db.entries.get(other)).toBeDefined()
    expect(await db.entrySkills.count()).toBe(0)
    expect(await db.evidence.count()).toBe(0)
    expect(await db.entryLinks.count()).toBe(0)
  })

  it('rolls back newly created rows when relationship validation fails', async () => {
    await expect(repository.saveEntry({ ...input, customCategory: 'New Category',
      skills: [{ label: 'Unsupported proof', stage: 'demonstrated' }],
    })).rejects.toThrow('linked evidence')
    expect(await db.skills.count()).toBe(0)
    expect(await db.categories.count()).toBe(10)
    expect(await db.entries.count()).toBe(0)
  })
})
