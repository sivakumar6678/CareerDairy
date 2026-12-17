import 'fake-indexeddb/auto'
import { expect, test } from 'vitest'
import { selectBackup, validatePayload, type WorkspaceData } from '../src/domain/backup-model'
import { initialCategories, JournalDb, JournalRepository } from '../src/data/journal-db'
import { BackupRepository } from '../src/data/backup-repository'
import { blankRange, goalState, growth, periodRange } from '../src/domain/growth'
import { entryDefaults, evidenceUrl } from '../src/domain/journal'

const empty: WorkspaceData = { profiles: [], categories: initialCategories, skills: [], entries: [], entrySkills: [], evidence: [], entryLinks: [], goals: [] }
const scope = { full: false, category: '', skill: '', project: '', from: '', to: '', entries: [] }
const time = '2026-12-14T00:00:00.000Z'

test('selective backup requires at least one positive selector', () => {
  expect(() => selectBackup(empty, scope, time)).toThrow(/filter|entry/i)
  expect(selectBackup(empty, { ...scope, category: 'learning' }, time).entries).toEqual([])
})

test('backup rejects IDs shared by different knowledge-map entity types', () => {
  const id = 'synthetic-collision'
  const data = {
    ...empty, skills: [{ id, label: 'Fixture skill', nameKey: 'fixture skill' }], entries: [{
      id, title: 'Fixture entry', categoryId: 'learning', occurredOn: '2026-12-14', createdAt: time, updatedAt: time,
      revision: 1, contribution: '', outcome: '', privateReflection: '',
    }],
  }
  expect(() => validatePayload(selectBackup(data, { ...scope, full: true }, time))).toThrow(/cross|different|unique/i)
})

test('date presets and empty analytics preserve inclusivity and zero state', () => {
  expect(periodRange('week', '2027-01-01', blankRange)).toEqual({ from: '2026-12-28', to: '2027-01-01' })
  expect(periodRange('year', '2024-02-29', blankRange)).toEqual({ from: '2024-01-01', to: '2024-02-29' })
  expect(growth([], [], blankRange, '2026-12-14')).toMatchObject({ time: 0, current: 0, longest: 0, practice: 0, projects: 0 })
})

test.each(['javascript:alert(1)', 'data:text/html,example', 'https://username:secret@example.test/'])('rejects unsafe URL scheme or embedded credentials: %s', value => {
  expect(() => evidenceUrl(value)).toThrow()
})

test('relationships are directional where applicable and workspace deletion clears linked data and preferences', async () => {
  const db = new JournalDb('qa-' + crypto.randomUUID())
  const repository = new JournalRepository(db)
  const backups = new BackupRepository(db)
  try {
    await repository.finishWelcome()
    await backups.reminders(14)
    const one = await repository.saveEntry({ ...entryDefaults(), title: 'QA entry one' })
    const two = await repository.saveEntry({ ...entryDefaults(), title: 'QA entry two' })
    await repository.setLink(one, two, 'related')
    await repository.setLink(two, one, 'related')
    await repository.setLink(two, one, 'supports')
    expect(await db.entryLinks.count()).toBe(2)
    const skill = await repository.saveSkill('Synthetic skill', 'QA')
    const goal = await repository.saveGoal({ title: 'Fixture goal', horizon: 'short', target: '2026-12-01', started: false, steps: [], skillIds: [skill], entryIds: [one] })
    expect(goalState((await db.goals.get(goal))!, '2026-12-14')).toBe('Overdue')
    await backups.clearWorkspace()
    const actual = await backups.snapshot()
    expect(actual).toEqual({ ...empty, categories: [...initialCategories].sort((a, b) => a.id.localeCompare(b.id)), drafts: [], templates: [] })
    expect(await db.settings.get('local')).toEqual({ id: 'local', workspaceEpoch: expect.any(String) })
  } finally { await db.delete() }
})
