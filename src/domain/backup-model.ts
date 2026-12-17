import { evidenceUrl, JournalError, nameKey, validDay, validStage, type Category, type Entry, type EntryLink, type EntrySkill, type Evidence, type Profile, type Skill, type SkillStage } from './journal'
import type { Draft, Template } from './capture'
import type { Goal } from './growth'

export interface WorkspaceData {
  profiles: Profile[]
  categories: Category[]
  skills: Skill[]
  entries: Entry[]
  entrySkills: EntrySkill[]
  evidence: Evidence[]
  entryLinks: EntryLink[]
  goals: Goal[]
  drafts?: Draft[]
  templates?: Template[]
}

export const tables = ['profiles', 'categories', 'skills', 'entries', 'entrySkills', 'evidence', 'entryLinks', 'goals', 'drafts', 'templates'] as const
export type WorkspaceTable = typeof tables[number]
export type WorkspaceRow = NonNullable<WorkspaceData[WorkspaceTable]>[number]
export interface BackupPayload extends WorkspaceData { schemaVersion: 2 | 3; backupId: string; exportedAt: string }
export const maxPlainBytes = 10 * 1024 * 1024
export const maxFileBytes = 16 * 1024 * 1024

type Shape = Record<string, (value: unknown) => boolean>
const string = (max: number, required = false) => (value: unknown) =>
  typeof value === 'string' && value.length <= max && (!required || value.trim().length > 0)
const short = string(200)
const required = string(200, true)
const long = string(20000)
const bool = (value: unknown) => typeof value === 'boolean'
const num = (max: number) => (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 1 && value <= max
const opt = (test: (value: unknown) => boolean) => (value: unknown) => value === undefined || test(value)
const id = (value: unknown) => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(value) && !['__proto__', 'constructor', 'prototype'].includes(value)
const day = (value: unknown) => typeof value === 'string' && validDay(value)
const timestamp = (value: unknown) => typeof value === 'string' &&
  /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value
const oneOf = (...options: unknown[]) => (value: unknown) => options.includes(value)
const list = (test: (value: unknown) => boolean, max: number) => (value: unknown) =>
  Array.isArray(value) && value.length <= max && value.every(test)
const uniqueIds = (value: unknown) => list(id, 10_000)(value) && new Set(value as string[]).size === (value as string[]).length
const canonical = (value: unknown) => string(4000, true)(value)
const safeUrl = (value: unknown) => {
  if (!string(25000, true)(value)) return false
  try { return Boolean(evidenceUrl(value as string)) } catch { return false }
}

function matches(value: unknown, shape: Shape): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).every(key => Object.hasOwn(shape, key)) &&
    Object.entries(shape).every(([key, test]) => test(Object.hasOwn(value, key) ? (value as Record<string, unknown>)[key] : undefined))
}

const schemas: Record<WorkspaceTable, Shape> = {
  drafts: { id, updatedAt: timestamp, input: value => matches(value, {
    title: short, occurredOn: string(10), categoryId: string(100), customCategory: short,
    contribution: long, outcome: long, privateReflection: long, duration: string(16), projectCompleted: opt(bool),
    skills: list(row => matches(row, { label: short, stage: value => validStage(value as SkillStage) }), 20),
    evidence: list(row => matches(row, { id: opt(id), label: short, url: string(2048), note: long }), 20),
  }) },
  templates: { id, label: required, nameKey: canonical, categoryId: id, contribution: long, outcome: long, favorite: bool },
  profiles: { id: oneOf('local'), displayName: short, headline: short, careerStage: short, bio: long, createdAt: timestamp, updatedAt: timestamp },
  categories: { id, label: required, nameKey: canonical, builtIn: bool },
  skills: { id, label: required, nameKey: canonical, group: opt(short) },
  entries: { id, title: required, occurredOn: day, categoryId: id, contribution: long, outcome: long, privateReflection: long,
    durationMinutes: opt(num(1440)), createdAt: timestamp, updatedAt: timestamp, revision: num(Number.MAX_SAFE_INTEGER - 1), projectCompleted: opt(bool) },
  entrySkills: { entryId: id, skillId: id, stage: value => validStage(value as SkillStage) },
  evidence: { id, entryId: id, label: required, type: oneOf('note', 'reference'), url: opt(safeUrl), note: opt(long), skillIds: uniqueIds },
  entryLinks: { fromId: id, toId: id, kind: oneOf('supports', 'related') },
  goals: { id, title: required, horizon: oneOf('short', 'long'), target: day, started: bool,
    steps: list(value => matches(value, { id, title: required, done: bool }), 40),
    skillIds: uniqueIds, entryIds: uniqueIds, completedOn: opt(day), completionHistory: list(day, 10_000), revision: num(Number.MAX_SAFE_INTEGER - 1) },
}

export function rowKey(row: WorkspaceRow): string {
  if ('id' in row) return row.id
  if ('entryId' in row) return JSON.stringify([row.entryId, row.skillId])
  return JSON.stringify([row.fromId, row.kind, row.toId])
}

function invalid(message = 'The backup has invalid or unsupported records. Nothing was changed.'): never {
  throw new JournalError(message)
}

export function validatePayload(value: unknown): BackupPayload {
  const meta = { schemaVersion: oneOf(1, 2, 3), backupId: id, exportedAt: timestamp }
  const legacy = (value as { schemaVersion?: unknown } | null)?.schemaVersion === 1
  const modern = (value as { schemaVersion?: unknown } | null)?.schemaVersion === 3
  const shape = { ...meta, ...Object.fromEntries(tables.filter(table => (!legacy || table !== 'goals') && (modern || (table !== 'drafts' && table !== 'templates'))).map(table =>
    [table, list(row => matches(row, schemas[table]), table === 'entries' ? 10_000 : 50_000)])) }
  if (!matches(value, shape)) invalid()
  if (tables.reduce((sum, table) => sum + ((value[table] as unknown[] | undefined)?.length ?? 0), 0) > 50_000) invalid('The backup exceeds the record limit.')
  const payload = {
    schemaVersion: modern ? 3 : 2, backupId: value.backupId, exportedAt: value.exportedAt,
    ...Object.fromEntries(tables.filter(table => modern || (table !== 'drafts' && table !== 'templates')).map(table => {
      const rows = (value[table] as Record<string, unknown>[] | undefined) ?? []
      return [table, rows.map(row => Object.fromEntries(
        Object.keys(schemas[table]).filter(key => Object.hasOwn(row, key)).map(key => [key, row[key]]),
      ))]
    })),
  } as unknown as BackupPayload
  for (const table of tables) {
    const rows = payload[table] ?? []
    if (new Set(rows.map(rowKey)).size !== rows.length) invalid('The backup contains duplicate record identifiers.')
  }
  const mapIds = [...payload.entries, ...payload.skills, ...payload.goals].map(row => row.id)
  if (new Set(mapIds).size !== mapIds.length) invalid('Journal, skill and goal identifiers must be unique across these record types.')
  for (const rows of [payload.skills, payload.categories, payload.templates ?? []]) {
    if (new Set(rows.map(row => row.nameKey)).size !== rows.length || rows.some(row => row.nameKey !== nameKey(row.label))) invalid('The backup contains invalid or duplicated names.')
  }
  const entries = new Set(payload.entries.map(row => row.id))
  if (payload.drafts?.some(row => entries.has(row.id))) invalid()
  const categories = new Set(payload.categories.map(row => row.id))
  if (payload.templates?.some(row => !categories.has(row.categoryId)) ||
      payload.drafts?.some(row => row.input.categoryId && !categories.has(row.input.categoryId))) invalid()
  const skills = new Set(payload.skills.map(row => row.id))
  const joins = new Set(payload.entrySkills.map(rowKey))
  for (const rows of [payload.entrySkills, payload.evidence]) {
    const perEntry = new Map<string, number>()
    for (const row of rows) {
      const count = (perEntry.get(row.entryId) ?? 0) + 1
      if (count > 20) invalid('An imported record has more than 20 skill or evidence items.')
      perEntry.set(row.entryId, count)
    }
  }
  const supported = new Set<string>()
  for (const item of payload.evidence) {
    if (!entries.has(item.entryId)) invalid('The backup contains a broken evidence relationship.')
    if (item.type === 'reference' ? !item.url : Boolean(item.url) || !item.note?.trim()) invalid()
    for (const skillId of item.skillIds) {
      const key = JSON.stringify([item.entryId, skillId])
      if (!joins.has(key)) invalid('The backup contains a broken evidence relationship.')
      supported.add(key)
    }
  }
  if (payload.entries.some(row => !categories.has(row.categoryId)) ||
    payload.entrySkills.some(row => !entries.has(row.entryId) || !skills.has(row.skillId) || (row.stage === 'demonstrated' && !supported.has(rowKey(row)))) ||
    payload.entryLinks.some(row => !entries.has(row.fromId) || !entries.has(row.toId) || row.fromId === row.toId || (row.kind === 'related' && row.fromId > row.toId)) ||
    payload.goals.some(row => row.entryIds.some(key => !entries.has(key)) || row.skillIds.some(key => !skills.has(key)) ||
      new Set(row.steps.map(step => step.id)).size !== row.steps.length ||
      Boolean(row.completedOn) !== Boolean(row.steps.length && row.steps.every(step => step.done)) ||
      (row.completedOn && row.completionHistory.at(-1) !== row.completedOn))) invalid('The backup contains an invalid relationship or goal state.')
  return payload
}

export type BackupScope = { full: boolean; category: string; skill: string; project: string; from: string; to: string; entries: string[]; includeGoals?: boolean }

export function selectBackup(data: WorkspaceData, scope: BackupScope, exportedAt = new Date().toISOString()): BackupPayload {
  const meta = { schemaVersion: 3 as const, backupId: crypto.randomUUID(), exportedAt }
  if (scope.full) return { ...data, drafts: data.drafts ?? [], templates: data.templates ?? [], ...meta }
  if (!scope.category && !scope.skill && !scope.project && !scope.from && !scope.to && !scope.entries.length) {
    invalid('Choose a filter or an individual entry for a selective backup. To back up everything, choose Full workspace.')
  }
  const selected = new Set(scope.entries)
  const skillEntries = new Set(data.entrySkills.filter(row => row.skillId === scope.skill).map(row => row.entryId))
  const projectEntries = new Set([scope.project])
  for (const row of data.entryLinks) {
    if (row.fromId === scope.project) projectEntries.add(row.toId)
    if (row.toId === scope.project) projectEntries.add(row.fromId)
  }
  const entries = data.entries.filter(row => (!scope.category || row.categoryId === scope.category) &&
    (!scope.skill || skillEntries.has(row.id)) && (!scope.project || projectEntries.has(row.id)) &&
    (!scope.from || row.occurredOn >= scope.from) && (!scope.to || row.occurredOn <= scope.to) &&
    (!selected.size || selected.has(row.id)))
  const entryIds = new Set(entries.map(row => row.id))
  const categoryIds = new Set(entries.map(row => row.categoryId))
  const entrySkills = data.entrySkills.filter(row => entryIds.has(row.entryId))
  const skillIds = new Set(entrySkills.map(row => row.skillId))
  return { ...meta, drafts: [], templates: [], profiles: [], entries, entrySkills, categories: data.categories.filter(row => categoryIds.has(row.id)),
    skills: data.skills.filter(row => skillIds.has(row.id)), evidence: data.evidence.filter(row => entryIds.has(row.entryId)),
    entryLinks: data.entryLinks.filter(row => entryIds.has(row.fromId) && entryIds.has(row.toId)),
    goals: scope.includeGoals ? data.goals.filter(row => row.entryIds.length > 0 && row.entryIds.every(id => entryIds.has(id)) &&
      row.skillIds.every(id => skillIds.has(id))) : [] }
}
