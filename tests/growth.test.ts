import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { describe, expect, it } from 'vitest'
import { JournalDb, JournalRepository } from '../src/data/journal-db'
import { builtInCategories, entryDefaults, localDay, type JournalEntry } from '../src/domain/journal'
import { blankRange, careerMap, dayCounts, filterJournal, goalState, growth, intensity, monthDays, moveDay, observations, periodRange, progress, streaks, type Goal } from '../src/domain/growth'

const skill = { id: 'skill', label: 'Fictional accessibility', nameKey: 'fictional accessibility' }
function record(id: string, date: string, category = 'learning', durationMinutes = 60): JournalEntry {
  return {
    entry: { id, occurredOn: date, categoryId: category, title: 'Test ' + id, contribution: 'Keyboard navigation',
      outcome: '', privateReflection: '', durationMinutes, createdAt: date + 'T00:00:00Z', updatedAt: date + 'T00:00:00Z', revision: 1,
      projectCompleted: id === 'project-finished' },
    category: builtInCategories.find(row => row.id === category)!,
    skills: [{ ...skill, stage: 'practiced' }],
    evidence: [{ id: id + '-proof', entryId: id, type: 'reference', url: 'https://example.test/sample', label: 'Artifact', skillIds: [skill.id] }],
  }
}

const sampleGoal: Goal = {
  id: 'goal', title: 'Build demo', horizon: 'short', target: '2024-03-01', started: false, steps: [
    { id: 'a', title: 'Draft', done: true }, { id: 'b', title: 'Review', done: false },
  ], skillIds: [skill.id], entryIds: ['learning-a'], revision: 1, completionHistory: [],
}

describe('growth calculations', () => {
  it('aggregates actual learning time and explicitly completed records in inclusive periods', () => {
    const rows = [record('learning-a', '2024-02-28'), record('learning-b', '2024-02-29', 'learning', 30),
      record('project-finished', '2024-02-29', 'projects'), record('project-open', '2024-02-29', 'projects'),
      record('achievement', '2024-02-29', 'achievements'), record('outside', '2024-03-01')]
    rows[1].skills = []
    const result = growth(rows, [{ ...sampleGoal, completedOn: '2024-02-29' }], { from: '2024-02-28', to: '2024-02-29' }, '2024-02-29')
    expect(result).toMatchObject({ time: 90, projects: 1, achievements: 1, goals: 1, longest: 2, current: 2, practice: 1 })
    expect(result.filtered).toHaveLength(5)
    expect(result.days.size).toBe(2)
    expect(result.skills.get(skill.id)?.minutes).toBe(60)
    expect(result.periods.get('2024-02')).toEqual({ count: 5, time: 90 })
  })

  it('handles leap days, year boundaries and the Monday-start week without local parsing', () => {
    expect(monthDays('2024-02')).toHaveLength(29)
    expect(monthDays('1900-02')).toHaveLength(28)
    expect(monthDays('9999-12')).toHaveLength(31)
    expect(moveDay('2024-12-31', 1)).toBe('2025-01-01')
    expect(periodRange('week', '2024-03-03', blankRange)).toEqual({ from: '2024-02-26', to: '2024-03-03' })
  })

  it('counts distinct days, ignores future streak days, and applies heatmap intensity bands', () => {
    const days = ['2024-02-28', '2024-02-29', '2024-02-29', '2024-03-01', '2024-04-01']
    expect(streaks(days, '2024-03-02')).toEqual({ current: 3, longest: 3 })
    expect(streaks(days, '2024-03-03')).toEqual({ current: 0, longest: 3 })
    expect(dayCounts([record('one', '2024-02-29'), record('two', '2024-02-29')]).get('2024-02-29')).toBe(2)
    expect([0, 1, 2, 3, 4, 50].map(intensity)).toEqual([0, 1, 2, 2, 3, 3])
  })

  it('combines normalized text, evidence, skill, category and date filters', () => {
    const rows = [record('learning-a', '2024-02-29'), record('project-open', '2024-02-29', 'projects')]
    expect(filterJournal(rows, { from: '2024-02-29', to: '2024-02-29' }, 'KEYBOARD example.test', 'learning', skill.id)).toEqual([rows[0]])
    expect(filterJournal(rows, { from: '2024-03-01', to: '' }, 'example.test')).toEqual([])
  })

  it('derives only recorded graph edges and bounds one neighborhood', () => {
    const rows = Array.from({ length: 35 }, (_, i) => record(i === 0 ? 'learning-a' : 'r' + i, '2024-02-29'))
    const graph = careerMap(rows, [skill], [{ fromId: 'learning-a', toId: 'r1', kind: 'supports' }], [sampleGoal], skill.id, '')
    expect(graph.nodes).toHaveLength(24)
    expect(graph.omitted).toBeGreaterThan(0)
    expect(graph.edges).toContainEqual({ from: 'learning-a', to: 'r1', kind: 'supports' })
    expect(graph.edges.filter(edge => edge.kind === 'supports')).toHaveLength(1)
    expect(graph.edges.some(edge => edge.kind === 'goal skill')).toBe(true)
    const empty = careerMap([], [], [], [], '', '')
    expect(empty.nodes).toEqual([])
    expect(empty.omitted).toBe(0)
  })

  it('reads goal status from milestones and target dates, and produces grounded observations', () => {
    expect(progress(sampleGoal)).toBe(50)
    expect(goalState(sampleGoal, '2024-03-01')).toBe('In progress')
    expect(goalState(sampleGoal, '2024-03-02')).toBe('Overdue')
    expect(goalState({ ...sampleGoal, completedOn: '2024-03-01' }, '2024-03-02')).toBe('Completed')
    expect(goalState({ ...sampleGoal, steps: [] }, '2024-02-29')).toBe('Pending')
    const lines = observations([record('learning-a', '2024-02-29')], [sampleGoal], [skill], '2024-02-29')
    expect(lines.join(' ')).toContain('Fictional accessibility had the most')
    expect(lines.join(' ')).toContain('Next goal deadline: Build demo')
  })
})

describe('growth persistence', () => {
  it('migrates actual v1 rows in place and preserves old category and skill identities', async () => {
    const name = 'migrate-' + crypto.randomUUID()
    const legacy = new Dexie(name)
    legacy.version(1).stores({
      profiles: 'id', categories: 'id,&nameKey', entries: 'id,occurredOn,categoryId,[categoryId+occurredOn]',
      skills: 'id,&nameKey', entrySkills: '[entryId+skillId],entryId,skillId', evidence: 'id,entryId',
      entryLinks: '[fromId+kind+toId],fromId,toId', settings: 'id',
    })
    const saved = record('learning-a', '2024-02-29')
    await legacy.table('categories').bulkAdd([...builtInCategories, { id: 'old-cert', label: 'Certifications', nameKey: 'certifications', builtIn: false }])
    await legacy.table('entries').add(saved.entry)
    await legacy.table('skills').add(skill)
    await legacy.table('entrySkills').add({ entryId: saved.entry.id, skillId: skill.id, stage: 'learning' })
    await legacy.table('evidence').bulkAdd(saved.evidence)
    await legacy.table('profiles').put({ id: 'local', displayName: 'Fictional Profile' })
    legacy.close()
    const db = new JournalDb(name)
    try {
      const data = await new JournalRepository(db).snapshot()
      expect(data.profile?.displayName).toBe('Fictional Profile')
      expect(data.journal[0].entry).toEqual(saved.entry)
      expect(data.journal[0].evidence).toEqual(saved.evidence)
      expect(data.journal[0].skills[0]).toMatchObject({ id: skill.id, stage: 'learning' })
      expect(data.categories.filter(row => row.nameKey === 'certifications').map(row => row.id)).toEqual(['old-cert'])
      expect(data.goals).toEqual([])
    } finally { await db.delete() }
  })

  it('requires local proof for demonstrated skills and keeps goal links and history consistent', async () => {
    const db = new JournalDb('relations-' + crypto.randomUUID())
    const repository = new JournalRepository(db)
    try {
      const id = await repository.saveEntry({ ...entryDefaults(), title: 'Synthetic record', evidence: [{ label: 'Artifact', url: '', note: 'Local proof' }] })
      const skillId = await repository.saveSkill('Mock skill', 'Engineering')
      await expect(repository.associateSkill(id, skillId, 'demonstrated', 'invalid')).rejects.toThrow('supporting evidence')
      const proof = (await repository.snapshot()).journal[0].evidence[0]
      await repository.associateSkill(id, skillId, 'demonstrated', proof.id)
      const data = await repository.snapshot()
      expect(data.journal[0].evidence[0].skillIds).toEqual([skillId])
      await expect(repository.setLink(id, id, 'related')).rejects.toThrow('different records')
      const goalId = await repository.saveGoal({ ...sampleGoal, entryIds: [id], skillIds: [skillId], steps: [{ id: 'one', title: 'Done', done: true }] })
      const goal = (await db.goals.get(goalId))!
      expect(goal.completionHistory).toEqual([localDay()])
      await repository.saveGoal({ ...goal, steps: [{ ...goal.steps[0], done: false }] }, goal)
      expect(await db.goals.get(goalId)).toMatchObject({ completedOn: undefined, completionHistory: [localDay()] })
      await repository.deleteEntry(data.journal[0].entry)
      expect((await db.goals.get(goalId))?.entryIds).toEqual([])
    } finally { await db.delete() }
  })
})
