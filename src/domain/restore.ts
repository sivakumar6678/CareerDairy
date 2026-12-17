import { rowKey, tables, validatePayload, type BackupPayload, type WorkspaceData, type WorkspaceRow, type WorkspaceTable } from './backup-model'

export type Choice = 'keep' | 'import' | 'skip'
export type Choices = Readonly<Record<string, Choice>>
export type RestoreAction = 'add' | 'update' | 'duplicate' | 'keep' | 'skip' | 'blocked'
export interface RestoreLine {
  key: string; table: WorkspaceTable; label: string; action: RestoreAction; conflict?: boolean; detail?: string
  changes?: { field: string; local: unknown; imported: unknown }[]
}
export interface RestorePlan {
  lines: RestoreLine[]
  writes: { table: WorkspaceTable; row: WorkspaceRow }[]
  consumedDrafts: string[]
  source: string
  error?: string
}

const identity = (table: WorkspaceTable, row: WorkspaceRow) => table + ':' + rowKey(row)

function sameRow(left: WorkspaceRow, right: WorkspaceRow) {
  const data = (row: WorkspaceRow) => JSON.stringify(Object.fromEntries(Object.entries(row).filter(([key]) => key !== 'revision')), (_key, value: unknown) =>
    value && typeof value === 'object' && !Array.isArray(value) ?
      Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b))) : value)
  return data(left) === data(right)
}
export const workspaceSignature = (data: WorkspaceData) => JSON.stringify(tables.map(table => data[table]))

export function planRestore(existing: WorkspaceData, incoming: BackupPayload, choices: Choices = {}): RestorePlan {
  const maps = Object.fromEntries(tables.map(table => [table, new Map<string, WorkspaceRow>((existing[table] ?? []).map(row => [rowKey(row), row]))])) as Record<WorkspaceTable, Map<string, WorkspaceRow>>
  const lines: RestoreLine[] = []
  const writes: RestorePlan['writes'] = []
  const categoryMap = new Map<string, string>()
  const skillMap = new Map<string, string>()
  const unavailable = new Set<string>()
  const title = (row: WorkspaceRow, table: WorkspaceTable) => 'title' in row ? row.title : 'label' in row ? row.label :
    'displayName' in row ? row.displayName || 'Local profile' : 'input' in row ? row.input.title || 'Untitled draft' : table === 'entrySkills' ? 'Skill association' : 'Record relationship'

  function compare(table: WorkspaceTable, original: WorkspaceRow, row: WorkspaceRow, dependencyBlocked = false, hardConflict?: string) {
    const key = identity(table, original)
    const current = maps[table].get(rowKey(row))
    const same = current && sameRow(current, row)
    const conflict = Boolean(current && !same)
    const choice = choices[key] ?? 'keep'
    let action: RestoreAction
    let detail: string | undefined
    if (hardConflict || dependencyBlocked) {
      action = 'blocked'
      detail = hardConflict ?? 'A related incoming record is blocked or was skipped.'
    } else if (same) action = 'duplicate'
    else if (!current) action = 'add'
    else if (choice === 'import') action = 'update'
    else action = choice
    if (action === 'add' || action === 'update') {
      const next = action === 'update' && current && 'revision' in current && 'revision' in row ? { ...row, revision: Math.max(current.revision, row.revision) + 1 } : row
      maps[table].set(rowKey(next), next)
      writes.push({ table, row: next })
    }
    if (action === 'blocked' || action === 'skip' || (action === 'keep' && (table === 'entries' || table === 'entrySkills'))) unavailable.add(key)
    const canChoose = Boolean(conflict && !hardConflict && !dependencyBlocked)
    const changes = current && canChoose ? [...new Set([...Object.keys(current), ...Object.keys(row)])].flatMap(field => {
      if (field === 'revision') return []
      const local = (current as unknown as Record<string, unknown>)[field]
      const imported = (row as unknown as Record<string, unknown>)[field]
      return JSON.stringify(local) === JSON.stringify(imported) ? [] : [{ field, local, imported }]
    }) : undefined
    lines.push({ table, label: title(original, table), key, action, conflict: canChoose, detail, changes })
  }

  function isBlocked(table: WorkspaceTable, key: string) { return unavailable.has(table + ':' + key) }

  for (const row of incoming.profiles) compare('profiles', row, row)
  for (const table of ['categories', 'skills'] as const) {
    const mapped = table === 'categories' ? categoryMap : skillMap
    const names = new Map((existing[table] ?? []).map(row => [row.nameKey, row.id]))
    const localRows = new Map((existing[table] ?? []).map(row => [row.id, row]))
    const targetCounts = new Map<string, number>()
    for (const row of incoming[table]) {
      const target = maps[table].has(row.id) ? row.id : names.get(row.nameKey) ?? row.id
      mapped.set(row.id, target)
      targetCounts.set(target, (targetCounts.get(target) ?? 0) + 1)
    }
    for (const row of incoming[table]) {
      const named = names.get(row.nameKey)
      const current = maps[table].get(row.id)
      const target = mapped.get(row.id)!
      const ambiguous = (targetCounts.get(target) ?? 0) > 1 || Boolean(current && named && named !== row.id) ||
        (table === 'categories' && current && 'builtIn' in current && current.builtIn && current.nameKey !== row.nameKey)
      const local = localRows.get(target)
      const mappedRow = { ...row, id: target }
      if (table === 'categories' && local && 'builtIn' in local && 'builtIn' in mappedRow) mappedRow.builtIn = local.builtIn
      compare(table, row, mappedRow, false, ambiguous ? 'The ID and name do not safely identify one local record.' : undefined)
    }
  }
  for (const row of incoming.entries) compare('entries', row, { ...row, categoryId: categoryMap.get(row.categoryId)! }, isBlocked('categories', row.categoryId))
  for (const row of incoming.entrySkills) compare('entrySkills', row, { ...row, skillId: skillMap.get(row.skillId)! },
    isBlocked('entries', row.entryId) || isBlocked('skills', row.skillId))
  const evidenceParents = new Map(existing.evidence.map(row => [row.id, row.entryId]))
  for (const row of incoming.evidence) {
    const parent = evidenceParents.get(row.id)
    compare('evidence', row, { ...row, skillIds: [...new Set(row.skillIds.map(id => skillMap.get(id)!))] },
      isBlocked('entries', row.entryId) || row.skillIds.some(id => isBlocked('skills', id) || isBlocked('entrySkills', JSON.stringify([row.entryId, id]))),
      parent && parent !== row.entryId ? 'This evidence ID already belongs to a different journal entry.' : undefined)
  }
  for (const row of incoming.entryLinks) compare('entryLinks', row, row, isBlocked('entries', row.fromId) || isBlocked('entries', row.toId))
  for (const row of incoming.goals) compare('goals', row, { ...row, skillIds: [...new Set(row.skillIds.map(id => skillMap.get(id)!))] },
    row.entryIds.some(id => isBlocked('entries', id)) || row.skillIds.some(id => isBlocked('skills', id)))

  const consumedDrafts = [...maps.drafts.keys()].filter(id => maps.entries.has(id))
  for (const id of consumedDrafts) maps.drafts.delete(id)
  for (const row of incoming.drafts ?? []) {
    const category = row.input.categoryId
    compare('drafts', row, { ...row, input: { ...row.input, categoryId: category ? categoryMap.get(category)! : '' } },
      Boolean(category && isBlocked('categories', category)), maps.entries.has(row.id) ? 'This draft has already been completed.' : undefined)
  }
  const templateNames = new Map((existing.templates ?? []).map(row => [row.nameKey, row.id]))
  for (const row of incoming.templates ?? []) {
    const target = templateNames.get(row.nameKey)
    const id = maps.templates.has(row.id) ? row.id : target ?? row.id
    compare('templates', row, { ...row, id, categoryId: categoryMap.get(row.categoryId)! }, isBlocked('categories', row.categoryId),
      target && target !== id ? 'Another local template has this name.' : undefined)
  }

  let error: string | undefined
  try {
    validatePayload({
      schemaVersion: 3, backupId: incoming.backupId, exportedAt: incoming.exportedAt,
      ...Object.fromEntries(tables.map(table => [table, [...maps[table].values()]])),
    })
  } catch { error = 'These choices would leave an invalid or unsupported workspace. Keep the affected local records together, or import their supporting records together.' }
  return { lines, writes, consumedDrafts, source: workspaceSignature(existing), error }
}

export function actionCounts(plan: RestorePlan) {
  const counts = { add: 0, update: 0, duplicate: 0, keep: 0, skip: 0, blocked: 0 }
  for (const line of plan.lines) counts[line.action]++
  return counts
}
