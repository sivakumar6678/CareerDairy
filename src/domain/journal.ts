export const categoryLabels = [
  'Learning', 'Skills', 'Projects', 'Work', 'Examinations', 'Interviews',
  'Achievements', 'Failures', 'Reflections', 'Goals',
]

export interface Category { id: string; label: string; nameKey: string; builtIn: boolean }
export interface Skill { id: string; label: string; nameKey: string; group?: string }
export type SkillStage = 'discovered' | 'learning' | 'practiced' | 'applied' | 'demonstrated'
export const validStage = (stage: SkillStage) => ['discovered', 'learning', 'practiced', 'applied', 'demonstrated'].includes(stage)
export interface EntrySkill { entryId: string; skillId: string; stage: SkillStage }
export interface Evidence { id: string; entryId: string; label: string; type: 'reference' | 'note'; url?: string; note?: string; skillIds: string[] }
export interface EntryLink { fromId: string; kind: 'supports' | 'related'; toId: string }
export interface ProfileInput { displayName: string; headline: string; careerStage: string; bio: string }
export interface Profile extends ProfileInput { id: 'local'; createdAt: string; updatedAt: string }
export interface BackupHistoryItem { id: string; createdAt: string; schemaVersion: number; entries: number; scope: 'full' | 'selective' }
export interface Settings { id: 'local'; welcomed?: boolean; lastBackupAt?: string; backupHistory?: BackupHistoryItem[]; backupReminderDays?: number; workspaceEpoch?: string }
export interface Entry {
  id: string; title: string; occurredOn: string; categoryId: string
  contribution: string; outcome: string; privateReflection: string; durationMinutes?: number
  createdAt: string; updatedAt: string; revision: number
  projectCompleted?: boolean
}
export interface EntryInput {
  title: string; occurredOn: string; categoryId: string; customCategory: string
  contribution: string; outcome: string; privateReflection: string; duration: string
  skills: { label: string; stage: SkillStage }[]
  evidence: { id?: string; label: string; url: string; note: string }[]
  projectCompleted?: boolean
}
export interface JournalEntry {
  entry: Entry
  category: Category
  skills: { id: string; label: string; stage: SkillStage }[]
  evidence: Evidence[]
}

export class JournalError extends Error {}

export const nameKey = (label: string) => label.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase()
export const builtInCategories: Category[] = categoryLabels.map(label => ({
  id: label.toLowerCase(), label, nameKey: nameKey(label), builtIn: true,
}))

export function localDay(date = new Date()) {
  return [String(date.getFullYear()).padStart(4, '0'), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

export function validDay(value: string) {
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function formatDay(value: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(undefined, { ...options, timeZone: 'UTC' }).format(new Date(value + 'T00:00:00Z'))
}

export function bounded(value: string, label: string, limit = 200, required = false) {
  const clean = value.trim()
  if (required && !clean) throw new JournalError(label + ' is required.')
  if (clean.length > limit) throw new JournalError(label + ' must be at most ' + limit + ' characters.')
  return clean
}

export function evidenceUrl(value: string) {
  if (!value) return ''
  let parsed: URL
  try { parsed = new URL(value) } catch { throw new JournalError('Enter a valid evidence URL starting with https:// or http://.') }
  if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password) {
    throw new JournalError('Evidence URLs must use HTTP or HTTPS and contain no embedded credentials.')
  }
  return parsed.href
}

export function validateEntry(input: EntryInput) {
  if (!validDay(input.occurredOn)) throw new JournalError('Choose a valid entry date.')
  const durationMinutes = input.duration.trim() ? Number(input.duration) : undefined
  if (durationMinutes !== undefined && (!/^\d+$/.test(input.duration.trim()) || !Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 1440)) {
    throw new JournalError('Enter a duration from 1 to 1,440 whole minutes.')
  }
  if (input.skills.length > 20 || input.evidence.length > 20) throw new JournalError('An entry can have up to 20 skills and 20 evidence items.')
  const skillKeys = new Set<string>()
  const skills = input.skills.map(({ label, stage }) => {
    const cleaned = bounded(label, 'Skill tag', 200, true)
    const key = nameKey(cleaned)
    if (skillKeys.has(key)) throw new JournalError('Use each skill tag once per entry.')
    skillKeys.add(key)
    if (!validStage(stage)) throw new JournalError('Choose a valid skill stage.')
    return { label: cleaned, nameKey: key, stage }
  })
  const evidence = input.evidence.map(item => {
    const url = evidenceUrl(bounded(item.url, 'Evidence URL', 2048))
    const note = bounded(item.note, 'Evidence note', 20_000)
    if (!url && !note) throw new JournalError('Add a URL or a note to each evidence item.')
    return { id: item.id, label: bounded(item.label, 'Evidence label', 200, true), url, note }
  })
  return {
    title: bounded(input.title, 'Title', 200, true),
    occurredOn: input.occurredOn,
    categoryId: input.categoryId,
    customCategory: bounded(input.customCategory, 'Category name'),
    contribution: bounded(input.contribution, 'Contribution', 20_000),
    outcome: bounded(input.outcome, 'Outcome', 20_000),
    privateReflection: bounded(input.privateReflection, 'Private notes', 20_000),
    projectCompleted: input.projectCompleted === true,
    durationMinutes, skills, evidence,
  }
}

export function entryDefaults(item?: JournalEntry, date = localDay()): EntryInput {
  return {
    title: item?.entry.title ?? '', occurredOn: item?.entry.occurredOn ?? date,
    categoryId: item?.category.id ?? 'learning', customCategory: '',
    contribution: item?.entry.contribution ?? '', outcome: item?.entry.outcome ?? '',
    privateReflection: item?.entry.privateReflection ?? '',
    duration: item?.entry.durationMinutes?.toString() ?? '',
    projectCompleted: item?.entry.projectCompleted ?? false,
    skills: item?.skills ?? [],
    evidence: item?.evidence.map(row => ({ id: row.id, label: row.label, url: row.url ?? '', note: row.note ?? '' })) ?? [],
  }
}

export function displayError(error: unknown) {
  if (error instanceof JournalError) return error.message
  if (error instanceof Error && error.name === 'QuotaExceededError') return 'This browser is out of storage. Your changes were not saved.'
  return 'CareerDiary could not access local storage. Check your browser settings and try again.'
}
