import { nameKey, validDay, type EntryLink, type JournalEntry, type Skill, type SkillStage } from './journal'

export interface Goal {
  id: string
  title: string
  horizon: 'short' | 'long'
  target: string
  started: boolean
  steps: { id: string; title: string; done: boolean }[]
  skillIds: string[]
  entryIds: string[]
  completedOn?: string
  completionHistory: string[]
  revision: number
}
export type GoalInput = Pick<Goal, 'title' | 'horizon' | 'target' | 'started' | 'steps' | 'skillIds' | 'entryIds'>
export type Range = { from: string; to: string }
export const stages: Record<SkillStage, string> = {
  discovered: 'Discovered', learning: 'Learned', practiced: 'Practiced', applied: 'Applied', demonstrated: 'Demonstrated',
}
export const blankRange: Range = { from: '', to: '' }

export function moveDay(day: string, delta: number) {
  const date = new Date(day + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() + delta)
  const result = date.toISOString().slice(0, 10)
  return validDay(result) ? result : ''
}

export function moveMonth(month: string, delta: number) {
  const [year, index] = month.split('-').map(Number)
  const offset = (year - 1) * 12 + index - 1 + delta
  if (offset < 0 || offset >= 9999 * 12) return month
  return String(Math.floor(offset / 12) + 1).padStart(4, '0') + '-' + String(offset % 12 + 1).padStart(2, '0')
}

export function monthDays(month: string) {
  const result: string[] = []
  for (let day = month + '-01'; day.startsWith(month + '-'); day = moveDay(day, 1)) result.push(day)
  return result
}

export const weekday = (day: string) => new Date(day + 'T00:00:00Z').getUTCDay()
export const within = (day: string, range: Range) => (!range.from || day >= range.from) && (!range.to || day <= range.to)
export function periodRange(period: string, today: string, custom: Range): Range {
  const month = today.slice(0, 7)
  if (period === 'week') return { from: moveDay(today, -((weekday(today) + 6) % 7)) || '0001-01-01', to: today }
  if (period === 'month') return { from: month + '-01', to: today }
  if (period === 'year') return { from: today.slice(0, 4) + '-01-01', to: today }
  return period === 'custom' ? custom : blankRange
}

export function dayCounts(items: JournalEntry[]) {
  const counts = new Map<string, number>()
  for (const { entry } of items) counts.set(entry.occurredOn, (counts.get(entry.occurredOn) ?? 0) + 1)
  return counts
}
export const intensity = (count: number) => count >= 4 ? 3 : count >= 2 ? 2 : count
export const minutes = (item: JournalEntry) => item.category.id === 'learning' ? item.entry.durationMinutes ?? 0 : 0
export const hours = (value: number) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(value / 60) + ' h'

export function streaks(days: Iterable<string>, today: string) {
  const sorted = [...new Set(days)].filter(day => day <= today).sort()
  let longest = 0
  let run = 0
  let previous = ''
  for (const day of sorted) {
    run = previous && moveDay(previous, 1) === day ? run + 1 : 1
    longest = Math.max(longest, run)
    previous = day
  }
  return { longest, current: previous === today || previous === moveDay(today, -1) ? run : 0 }
}

export function progress(goal: Goal) {
  return Math.round(goal.steps.filter(step => step.done).length / goal.steps.length * 100) || 0
}
export function goalState(goal: Goal, today: string) {
  if (goal.completedOn) return 'Completed'
  if (goal.target < today) return 'Overdue'
  return goal.started || goal.steps.some(step => step.done) ? 'In progress' : 'Pending'
}

export function filterJournal(items: JournalEntry[], range: Range, query = '', category = '', skill = '') {
  const terms = nameKey(query).split(' ').filter(Boolean)
  return items.filter(item => {
    const { entry, evidence, skills } = item
    if (!within(entry.occurredOn, range) || (category && item.category.id !== category) ||
      (skill && !skills.some(tag => tag.id === skill))) return false
    if (!terms.length) return true
    const bundle = nameKey([entry.title, entry.contribution, entry.outcome, entry.privateReflection, entry.occurredOn,
      item.category.label, ...skills.map(tag => tag.label), ...evidence.flatMap(row => [row.label, row.note, row.url])].join(' '))
    return terms.every(term => bundle.includes(term))
  })
}

export function growth(items: JournalEntry[], goals: Goal[], range: Range, today: string) {
  const filtered = filterJournal(items, range)
  const days = dayCounts(filtered)
  const categories = new Map<string, number>()
  const skills = new Map<string, { label: string; minutes: number; count: number }>()
  const periods = new Map<string, { count: number; time: number }>()
  for (const item of filtered) {
    const time = minutes(item)
    const month = item.entry.occurredOn.slice(0, 7)
    const period = periods.get(month) ?? { count: 0, time: 0 }
    period.count++; period.time += time
    periods.set(month, period)
    categories.set(item.category.label, (categories.get(item.category.label) ?? 0) + 1)
    for (const tag of item.skills) {
      const value = skills.get(tag.id) ?? { label: tag.label, minutes: 0, count: 0 }
      value.count++; value.minutes += time
      skills.set(tag.id, value)
    }
  }
  return {
    filtered, days, categories, skills, periods,
    time: filtered.reduce((sum, item) => sum + minutes(item), 0),
    practice: new Set(filtered.flatMap(item => item.skills.filter(tag => ['practiced', 'applied', 'demonstrated'].includes(tag.stage)).map(tag => tag.id))).size,
    projects: filtered.filter(item => item.category.id === 'projects' && item.entry.projectCompleted).length,
    achievements: filtered.filter(item => item.category.id === 'achievements').length,
    goals: goals.filter(goal => goal.completedOn && within(goal.completedOn, range)).length,
    ...streaks(days.keys(), today),
  }
}

export function observations(journal: JournalEntry[], goals: Goal[], skills: Skill[], today: string) {
  const month = today.slice(0, 7)
  const previous = moveMonth(month, -1)
  const recent = filterJournal(journal, { from: month + '-01', to: today })
  const before = previous === month ? [] : filterJournal(journal, { from: previous + '-01', to: monthDays(previous).at(-1)! })
  const data = growth(recent, goals, blankRange, today)
  const practice = new Map<string, number>()
  for (const item of recent) for (const skill of item.skills) {
    if (['practiced', 'applied', 'demonstrated'].includes(skill.stage)) practice.set(skill.label, (practice.get(skill.label) ?? 0) + 1)
  }
  const top = (values: Map<string, number>) => [...values].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
  const mostPracticed = top(practice)
  const mostActive = top(data.categories)
  const latest = new Set(journal.filter(item => within(item.entry.occurredOn, { from: moveDay(today, -29), to: today })).flatMap(item => item.skills.map(skill => skill.id)))
  const inactive = skills.filter(skill => !latest.has(skill.id)).map(skill => skill.label)
  const upcoming = goals.filter(goal => !goal.completedOn && within(goal.target, { from: today, to: moveDay(today, 14) || '9999-12-31' })).sort((a, b) => a.target.localeCompare(b.target))
  const complete = goals.filter(goal => goal.completedOn?.startsWith(month) && goal.completedOn <= today)
  const lines: string[] = []
  if (mostPracticed) lines.push(mostPracticed[0] + ' had the most practice, application or demonstration records this month (' + mostPracticed[1] + ').')
  const previousTime = before.reduce((total, item) => total + minutes(item), 0)
  if (data.time || previousTime) lines.push(hours(data.time) + ' recorded this month to date, compared with ' + hours(previousTime) + ' last month.')
  if (mostActive) lines.push(mostActive[0] + ' was the most recorded category this month (' + mostActive[1] + ').')
  if (inactive.length) lines.push('No activity in the last 30 days for ' + inactive.slice(0, 4).join(', ') + (inactive.length > 4 ? ' and ' + (inactive.length - 4) + ' others.' : '.'))
  if (upcoming.length) lines.push('Next goal deadline: ' + upcoming[0].title + ' on ' + upcoming[0].target + '.')
  if (complete.length || data.projects) lines.push(complete.length + ' goals and ' + data.projects + ' projects completed this month.')
  return lines
}

export function careerMap(journal: JournalEntry[], skills: Skill[], links: EntryLink[], goals: Goal[], focus: string, category: string) {
  const entries = journal.filter(item => !category || item.category.id === category || item.entry.id === focus)
  const entryIds = new Set(entries.map(item => item.entry.id))
  const goalIds = new Set(goals.map(goal => goal.id))
  const catalog = [
    ...entries.map(item => ({ id: item.entry.id, label: item.entry.title, kind: item.category.label })),
    ...skills.map(skill => ({ id: skill.id, label: skill.label, kind: 'Skill' })),
    ...goals.map(goal => ({ id: goal.id, label: goal.title, kind: 'Goal' })),
  ]
  const edges = [
    ...links.filter(link => entryIds.has(link.fromId) && entryIds.has(link.toId)).map(link => ({ from: link.fromId, to: link.toId, kind: link.kind })),
    ...entries.flatMap(item => item.skills.map(skill => ({ from: item.entry.id, to: skill.id, kind: 'skill' }))),
    ...goals.flatMap(goal => [
      ...goal.entryIds.filter(id => entryIds.has(id)).map(id => ({ from: goal.id, to: id, kind: 'goal record' })),
      ...goal.skillIds.map(id => ({ from: goal.id, to: id, kind: 'goal skill' })),
    ]),
  ]
  const byId = new Map(catalog.map(node => [node.id, node]))
  const adjacent = new Map<string, Set<string>>()
  for (const edge of edges) {
    if (!adjacent.has(edge.from)) adjacent.set(edge.from, new Set())
    if (!adjacent.has(edge.to)) adjacent.set(edge.to, new Set())
    adjacent.get(edge.from)!.add(edge.to)
    adjacent.get(edge.to)!.add(edge.from)
  }
  const initial = byId.has(focus) ? focus : catalog[0]?.id
  if (!initial) return { catalog, nodes: [], omitted: 0, edges: [] }
  const explicit = new Set(links.flatMap(link => link.fromId === initial ? [link.toId] : link.toId === initial ? [link.fromId] : []))
  const weight = (id: string) => explicit.has(id) ? 0 : entryIds.has(id) ? 2 : 1
  const neighbors = [...(adjacent.get(initial) ?? [])].sort((a, b) => weight(a) - weight(b))
  const hubs = neighbors.filter(id => !entryIds.has(id) && !goalIds.has(id)).slice(0, 5)
  const candidates = new Set([initial, ...neighbors, ...hubs.flatMap(id => [...(adjacent.get(id) ?? [])])])
  const nodes = [...candidates].flatMap(id => byId.get(id) ?? []).slice(0, 24)
  const visible = new Set(nodes.map(node => node.id))
  return { catalog, nodes, omitted: Math.max(0, candidates.size - nodes.length), edges: edges.filter(edge => visible.has(edge.from) && visible.has(edge.to)) }
}
