import Dexie, { type EntityTable, type Table } from 'dexie'
import {
  bounded, builtInCategories, JournalError, localDay, nameKey, validDay, validStage, validateEntry,
  type Category, type Entry, type EntryInput, type EntryLink, type EntrySkill,
  type Evidence, type JournalEntry, type Profile, type ProfileInput, type Settings, type Skill,
} from '../domain/journal'
import type { SkillStage } from '../domain/journal'
import { validateTemplate, type Draft, type Template } from '../domain/capture'
import type { Goal, GoalInput } from '../domain/growth'

const schemaVersion = 3
const certification: Category = { id: 'certifications', nameKey: 'certifications', label: 'Certifications', builtIn: true }
export const initialCategories = [...builtInCategories, certification]
const legacyStores = {
  profiles: 'id', categories: 'id,&nameKey',
  entries: 'id,occurredOn,categoryId,[categoryId+occurredOn]',
  skills: 'id,&nameKey', entrySkills: '[entryId+skillId],entryId,skillId',
  evidence: 'id,entryId', entryLinks: '[fromId+kind+toId],fromId,toId', settings: 'id',
}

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
  goals!: EntityTable<Goal, 'id'>
  templates!: EntityTable<Template, 'id'>
  drafts!: EntityTable<Draft, 'id'>
  private obsolete = false

  constructor(name = 'CareerDiary') {
    super(name)
    this.version(1).stores(legacyStores)
    this.version(2).stores({ goals: 'id,target' }).upgrade(async tx => {
      const categories = tx.table<Category, string>('categories')
      if (!await categories.where('nameKey').equals(certification.nameKey).first()) await categories.add(certification)
    })
    this.version(schemaVersion).stores({ templates: 'id,&nameKey', drafts: 'id,updatedAt' })
    this.on('populate', () => this.categories.bulkAdd(initialCategories))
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
    const { profiles, settings, categories, entries, skills, entrySkills, evidence, goals, entryLinks } = this.db
    return this.db.transaction('r', [profiles, settings, categories, entries, skills, entrySkills, evidence, goals, entryLinks], async () => {
      const [profile, preferences, types, records, tags, assignments, references, goalRows, links] = await Promise.all([
        profiles.get('local'), settings.get('local'), categories.toArray(), entries.toArray(),
        skills.toArray(), entrySkills.toArray(), evidence.toArray(), goals.toArray(), entryLinks.toArray(),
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
          id: item.skillId, label: skillsById.get(item.skillId) ?? '', stage: item.stage,
        }))
        return { entry, category, skills: entryTags, evidence: evidenceByEntry.get(entry.id) ?? [] } satisfies JournalEntry
      })
      return { profile, settings: preferences, welcomed: Boolean(preferences?.welcomed), categories: types, journal, tags, goals: goalRows, links }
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

  async captureLibrary() {
    await this.db.ready()
    return this.db.transaction('r', [this.db.drafts, this.db.templates], async () => ({
      drafts: await this.db.drafts.orderBy('updatedAt').reverse().toArray(),
      templates: await this.db.templates.toArray(),
    }))
  }

  async saveDraft(id: string, input: EntryInput, epoch?: string) {
    await this.db.ready()
    return this.db.transaction('rw', [this.db.settings, this.db.drafts, this.db.entries], async () => {
      await this.checkCaptureEpoch(epoch)
      if (await this.db.entries.get(id)) throw new JournalError('This draft has already been completed.')
      await this.db.drafts.put({ id, input, updatedAt: new Date().toISOString() })
    })
  }

  async deleteDraft(id: string, epoch?: string) {
    await this.db.ready()
    await this.db.transaction('rw', [this.db.settings, this.db.drafts], async () => {
      await this.checkCaptureEpoch(epoch)
      await this.db.drafts.delete(id)
    })
  }

  async saveTemplate(template: Template, epoch?: string) {
    const values = validateTemplate(template)
    await this.db.ready()
    await this.db.transaction('rw', [this.db.settings, this.db.templates, this.db.categories], async () => {
      await this.checkCaptureEpoch(epoch)
      if (!await this.db.categories.get(values.categoryId)) throw new JournalError('Choose a category.')
      const existing = await this.db.templates.where('nameKey').equals(values.nameKey).first()
      if (existing && existing.id !== values.id) throw new JournalError('A template with this name already exists.')
      await this.db.templates.put(values)
    })
  }

  async deleteTemplate(id: string, epoch?: string) {
    await this.db.ready()
    await this.db.transaction('rw', [this.db.settings, this.db.templates], async () => {
      await this.checkCaptureEpoch(epoch)
      await this.db.templates.delete(id)
    })
  }

  private async checkCaptureEpoch(epoch?: string) {
    if ((await this.db.settings.get('local'))?.workspaceEpoch !== epoch) throw new JournalError('The workspace was cleared.')
  }

  async saveEntry(input: EntryInput, editing?: Pick<Entry, 'id' | 'revision'>, capture?: { id: string; epoch?: string }) {
    const values = validateEntry(input)
    await this.db.ready()
    const { categories, entries, skills, entrySkills, evidence } = this.db
    return this.db.transaction('rw', [categories, entries, skills, entrySkills, evidence, this.db.drafts, this.db.settings], async () => {
      if (capture) {
        await this.checkCaptureEpoch(capture.epoch)
        if (await entries.get(capture.id)) return capture.id
      }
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

      const id = existing?.id ?? capture?.id ?? crypto.randomUUID()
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
        projectCompleted: categoryId === 'projects' && values.projectCompleted,
        durationMinutes: values.durationMinutes, createdAt: existing?.createdAt ?? now, updatedAt: now,
        revision: (existing?.revision ?? 0) + 1,
      })
      await entrySkills.where('entryId').equals(id).delete()
      await evidence.where('entryId').equals(id).delete()
      await entrySkills.bulkAdd(assignments)
      await evidence.bulkAdd(references)
      if (capture) await this.db.drafts.delete(capture.id)
      return id
    })
  }

  async deleteEntry(entry: Pick<Entry, 'id' | 'revision'>) {
    await this.db.ready()
    const { entries, entrySkills, entryLinks, evidence, goals } = this.db
    await this.db.transaction('rw', [entries, entrySkills, entryLinks, evidence, goals], async () => {
      const current = await entries.get(entry.id)
      if (current?.revision !== entry.revision) throw new JournalError('This entry changed. Close this dialog and try again.')
      await entrySkills.where('entryId').equals(entry.id).delete()
      await evidence.where('entryId').equals(entry.id).delete()
      await entryLinks.where('fromId').equals(entry.id).delete()
      await entryLinks.where('toId').equals(entry.id).delete()
      await goals.filter(goal => goal.entryIds.includes(entry.id)).modify(goal => {
        goal.entryIds = goal.entryIds.filter(id => id !== entry.id)
        goal.revision++
      })
      await entries.delete(entry.id)
    })
  }

  async saveSkill(label: string, group: string, editing?: Skill) {
    const clean = bounded(label, 'Skill name', 200, true)
    const groupName = bounded(group, 'Skill group')
    await this.db.ready()
    const { skills, entries, entrySkills } = this.db
    return this.db.transaction('rw', [skills, entries, entrySkills], async () => {
      const existing = editing && await skills.get(editing.id)
      if (editing && (!existing || existing.label !== editing.label || existing.group !== editing.group)) {
        throw new JournalError('This skill changed. Reopen it before saving.')
      }
      const key = nameKey(clean)
      const duplicate = await skills.where('nameKey').equals(key).first()
      if (duplicate && duplicate.id !== existing?.id) throw new JournalError('A skill with this name already exists.')
      const id = existing?.id ?? crypto.randomUUID()
      await skills.put({ id, label: clean, nameKey: key, group: groupName })
      if (existing && existing.label !== clean) {
        const joins = await entrySkills.where('skillId').equals(id).toArray()
        await entries.where('id').anyOf(joins.map(row => row.entryId)).modify(row => { row.revision++ })
      }
      return id
    })
  }

  async associateSkill(entryId: string, skillId: string, stage: SkillStage | '', evidenceId = '') {
    if (stage && !validStage(stage)) throw new JournalError('Choose a valid skill stage.')
    await this.db.ready()
    const { skills, entries, entrySkills, evidence } = this.db
    await this.db.transaction('rw', [skills, entries, entrySkills, evidence], async () => {
      const entry = await entries.get(entryId)
      if (!entry || !await skills.get(skillId)) throw new JournalError('Choose an existing skill and record.')
      const references = await evidence.where('entryId').equals(entryId).toArray()
      if ((stage === 'demonstrated' || evidenceId) && !references.some(row => row.id === evidenceId)) {
        throw new JournalError('Choose supporting evidence from this record to declare Demonstrated.')
      }
      if (stage && !await entrySkills.get([entryId, skillId]) && await entrySkills.where('entryId').equals(entryId).count() >= 20) {
        throw new JournalError('This entry already has 20 skills.')
      }
      if (stage) await entrySkills.put({ entryId, skillId, stage })
      else await entrySkills.delete([entryId, skillId])
      for (const row of references) {
        const selected = Boolean(stage) && row.id === evidenceId
        if (selected !== row.skillIds.includes(skillId)) {
          await evidence.update(row.id, { skillIds: selected ? [...row.skillIds, skillId] : row.skillIds.filter(id => id !== skillId) })
        }
      }
      await entries.update(entryId, { revision: entry.revision + 1, updatedAt: new Date().toISOString() })
    })
  }

  async setLink(fromId: string, toId: string, kind: EntryLink['kind'], remove = false) {
    if (!fromId || !toId || fromId === toId || !['related', 'supports'].includes(kind)) throw new JournalError('Choose two different records.')
    if (kind === 'related' && fromId > toId) [fromId, toId] = [toId, fromId]
    await this.db.ready()
    const { entries, entryLinks } = this.db
    await this.db.transaction('rw', [entries, entryLinks], async () => {
      if (!await entries.get(fromId) || !await entries.get(toId)) throw new JournalError('A selected record no longer exists.')
      if (remove) await entryLinks.delete([fromId, kind, toId])
      else await entryLinks.put({ fromId, toId, kind })
    })
  }

  async saveGoal(input: GoalInput, editing?: Pick<Goal, 'id' | 'revision'>) {
    const title = bounded(input.title, 'Goal title', 200, true)
    if (!validDay(input.target) || !['short', 'long'].includes(input.horizon)) throw new JournalError('Choose a valid goal type and target date.')
    if (input.steps.length > 40) throw new JournalError('A goal can have up to 40 milestones.')
    const steps = input.steps.map(step => ({ ...step, title: bounded(step.title, 'Milestone', 200, true) }))
    const skillIds = [...new Set(input.skillIds)]
    const entryIds = [...new Set(input.entryIds)]
    await this.db.ready()
    const { goals, skills, entries } = this.db
    return this.db.transaction('rw', [goals, skills, entries], async () => {
      const old = editing ? await goals.get(editing.id) : undefined
      if (editing && old?.revision !== editing.revision) throw new JournalError('This goal changed. Reopen it before saving.')
      if ((await skills.bulkGet(skillIds)).some(row => !row) || (await entries.bulkGet(entryIds)).some(row => !row)) {
        throw new JournalError('A selected skill or entry no longer exists.')
      }
      const complete = Boolean(steps.length && steps.every(step => step.done))
      const completedOn = complete ? old?.completedOn ?? localDay() : undefined
      const history = old?.completionHistory ?? []
      const id = old?.id ?? crypto.randomUUID()
      await goals.put({ id, title, horizon: input.horizon, target: input.target, started: input.started, steps,
        skillIds, entryIds, completedOn, completionHistory: completedOn && !old?.completedOn ? [...history, completedOn] : history,
        revision: (old?.revision ?? 0) + 1 })
      return id
    })
  }

  async deleteGoal(goal: Goal) {
    await this.db.ready()
    await this.db.transaction('rw', this.db.goals, async () => {
      if ((await this.db.goals.get(goal.id))?.revision !== goal.revision) throw new JournalError('This goal changed. Reopen it before deleting.')
      await this.db.goals.delete(goal.id)
    })
  }
}

export const repository = new JournalRepository(new JournalDb())
