import Dexie, { type EntityTable, type Table } from 'dexie'
import {
  bounded, builtInCategories, JournalError, nameKey, validateEntry,
  type Category, type Entry, type EntryInput, type EntryLink, type EntrySkill,
  type Evidence, type JournalEntry, type Profile, type ProfileInput, type Settings, type Skill,
} from '../domain/journal'

const schemaVersion = 1

function byEntry<T extends { entryId: string }>(rows: T[]) {
  const groups = new Map<string, T[]>()
  for (const row of rows) {
    const group = groups.get(row.entryId)
    if (group) group.push(row)
    else groups.set(row.entryId, [row])
  }
  return groups
}

export class JournalDb extends Dexie {
  profiles!: EntityTable<Profile, 'id'>
  categories!: EntityTable<Category, 'id'>
  entries!: EntityTable<Entry, 'id'>
  skills!: EntityTable<Skill, 'id'>
  entrySkills!: Table<EntrySkill, [string, string]>
  evidence!: EntityTable<Evidence, 'id'>
  entryLinks!: Table<EntryLink, [string, EntryLink['kind'], string]>
  settings!: EntityTable<Settings, 'id'>
  private obsolete = false

  constructor(name = 'CareerDiary') {
    super(name)
    this.version(schemaVersion).stores({
      profiles: 'id', categories: 'id,&nameKey',
      entries: 'id,occurredOn,categoryId,[categoryId+occurredOn]',
      skills: 'id,&nameKey', entrySkills: '[entryId+skillId],entryId,skillId',
      evidence: 'id,entryId', entryLinks: '[fromId+kind+toId],fromId,toId', settings: 'id',
    })
    this.on('populate', () => this.categories.bulkAdd(builtInCategories))
    this.on('versionchange', () => {
      this.obsolete = true
      this.close()
    })
  }

  async ready() {
    if (this.obsolete) throw new JournalError('CareerDiary was updated in another tab. Reload before continuing.')
    await this.open()
    const nativeVersion = this.backendDB().version
    if (nativeVersion !== schemaVersion * 10) {
      this.close()
      throw new JournalError('This diary requires a compatible CareerDiary version. Reload to check for an update.')
    }
  }
}

export class JournalRepository {
  constructor(readonly db: JournalDb) {}

  async snapshot() {
    await this.db.ready()
    const { profiles, settings, categories, entries, skills, entrySkills, evidence } = this.db
    return this.db.transaction('r', [profiles, settings, categories, entries, skills, entrySkills, evidence], async () => {
      const [profile, preferences, types, records, tags, assignments, references] = await Promise.all([
        profiles.get('local'), settings.get('local'), categories.toArray(), entries.toArray(),
        skills.toArray(), entrySkills.toArray(), evidence.toArray(),
      ])
      const categoriesById = new Map(types.map(item => [item.id, item]))
      const skillsById = new Map(tags.map(item => [item.id, item.label]))
      const assignmentsByEntry = byEntry(assignments)
      const evidenceByEntry = byEntry(references)
      const journal = records.sort((a, b) => b.occurredOn.localeCompare(a.occurredOn) ||
        b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id)).map(entry => {
        const category = categoriesById.get(entry.categoryId)
        if (!category) throw new JournalError('An entry has a missing category. Reload before editing.')
        const entryTags = (assignmentsByEntry.get(entry.id) ?? []).map(item => ({
          label: skillsById.get(item.skillId) ?? '', stage: item.stage,
        }))
        return { entry, category, skills: entryTags, evidence: evidenceByEntry.get(entry.id) ?? [] } satisfies JournalEntry
      })
      return { profile, welcomed: Boolean(preferences?.welcomed), categories: types, journal }
    })
  }

  async finishWelcome() {
    await this.db.ready()
    const { settings } = this.db
    await this.db.transaction('rw', settings, async () => {
      await settings.put({ ...await settings.get('local'), id: 'local', welcomed: true })
    })
  }

  async saveProfile(input: ProfileInput) {
    const profile = {
      displayName: bounded(input.displayName, 'Name'),
      headline: bounded(input.headline, 'Headline'),
      careerStage: bounded(input.careerStage, 'Career stage'),
      bio: bounded(input.bio, 'Bio', 20_000),
    }
    await this.db.ready()
    const { profiles, settings } = this.db
    await this.db.transaction('rw', profiles, settings, async () => {
      const now = new Date().toISOString()
      const existing = await profiles.get('local')
      await profiles.put({ ...profile, id: 'local', createdAt: existing?.createdAt ?? now, updatedAt: now })
      await settings.put({ ...await settings.get('local'), id: 'local', welcomed: true })
    })
  }

  async saveEntry(input: EntryInput, editing?: Pick<Entry, 'id' | 'revision'>) {
    const values = validateEntry(input)
    await this.db.ready()
    const { categories, entries, skills, entrySkills, evidence } = this.db
    return this.db.transaction('rw', [categories, entries, skills, entrySkills, evidence], async () => {
      const existing = editing ? await entries.get(editing.id) : undefined
      if (editing && existing?.revision !== editing.revision) {
        throw new JournalError('This entry changed in another tab. Close the editor and reopen it before saving.')
      }
      let categoryId = values.categoryId
      if (values.customCategory) {
        const key = nameKey(values.customCategory)
        const category = await categories.where('nameKey').equals(key).first()
        categoryId = category?.id ?? crypto.randomUUID()
        if (!category) await categories.add({ id: categoryId, nameKey: key, label: values.customCategory, builtIn: false })
      } else if (!await categories.get(categoryId)) {
        throw new JournalError('Choose a category.')
      }

      const id = existing?.id ?? crypto.randomUUID()
      const now = new Date().toISOString()
      const oldEvidence = new Map((await evidence.where('entryId').equals(id).toArray()).map(row => [row.id, row]))
      const assignments: EntrySkill[] = []
      for (const tag of values.skills) {
        let skill = await skills.where('nameKey').equals(tag.nameKey).first()
        if (!skill) {
          skill = { id: crypto.randomUUID(), label: tag.label, nameKey: tag.nameKey }
          await skills.add(skill)
        }
        assignments.push({ entryId: id, skillId: skill.id, stage: tag.stage })
      }
      const skillIds = new Set(assignments.map(item => item.skillId))
      const references: Evidence[] = values.evidence.map(item => {
        const previous = item.id ? oldEvidence.get(item.id) : undefined
        return {
          id: previous?.id ?? crypto.randomUUID(), entryId: id, label: item.label,
          type: item.url ? 'reference' : 'note', url: item.url || undefined, note: item.note || undefined,
          skillIds: (previous?.skillIds ?? []).filter(skillId => skillIds.has(skillId)),
        }
      })
      const referenceIds = new Set(references.map(row => row.id))
      if (referenceIds.size !== references.length) throw new JournalError('Use each evidence item once per entry.')
      if (assignments.some(tag => tag.stage === 'demonstrated' && !references.some(row => row.skillIds.includes(tag.skillId)))) {
        throw new JournalError('Demonstrated skills require linked evidence. Change the stage to Applied before saving.')
      }
      await entries.put({
        id, categoryId, title: values.title, occurredOn: values.occurredOn,
        contribution: values.contribution, outcome: values.outcome, privateReflection: values.privateReflection,
        durationMinutes: values.durationMinutes, createdAt: existing?.createdAt ?? now, updatedAt: now,
        revision: (existing?.revision ?? 0) + 1,
      })
      await entrySkills.where('entryId').equals(id).delete()
      await evidence.where('entryId').equals(id).delete()
      await entrySkills.bulkAdd(assignments)
      await evidence.bulkAdd(references)
      return id
    })
  }

  async deleteEntry(entry: Pick<Entry, 'id' | 'revision'>) {
    await this.db.ready()
    const { entries, entrySkills, entryLinks, evidence } = this.db
    await this.db.transaction('rw', [entries, entrySkills, entryLinks, evidence], async () => {
      const current = await entries.get(entry.id)
      if (current?.revision !== entry.revision) throw new JournalError('This entry changed. Close this dialog and try again.')
      await entrySkills.where('entryId').equals(entry.id).delete()
      await evidence.where('entryId').equals(entry.id).delete()
      await entryLinks.where('fromId').equals(entry.id).delete()
      await entryLinks.where('toId').equals(entry.id).delete()
      await entries.delete(entry.id)
    })
  }
}

export const repository = new JournalRepository(new JournalDb())
