import { bounded, nameKey, entryDefaults, type EntryInput } from './journal'

export type Draft = { id: string; updatedAt: string; input: EntryInput }
export type Template = { id: string; label: string; nameKey: string; categoryId: string; contribution: string; outcome: string; favorite: boolean }

export const builtInTemplates = [
  ['Learning', 'learning', 'What did you study?', 'What can you now explain or do?'],
  ['Project', 'projects', 'What did you build?', 'What changed or shipped?'],
  ['Work experience', 'work', 'What was your contribution?', 'What was the result?'],
  ['Interview', 'interviews', 'What did you discuss?', 'What will you follow up on?'],
  ['Examination', 'examinations', 'What did you prepare?', 'What would you improve?'],
  ['Achievement', 'achievements', 'What did you accomplish?', 'What evidence supports it?'],
  ['Failure and lessons learned', 'failures', 'What did you try?', 'What did you learn?'],
  ['Reflection', 'reflections', 'What happened?', 'What would you change?'],
  ['Idea', 'reflections', 'What is your idea?', 'What could you try next?'],
  ['Networking', 'work', 'What did you discuss?', 'What follow-up did you agree on?'],
  ['General professional activity', 'work', 'What did you do?', 'What resulted?'],
].map(([label, categoryId, contribution, outcome]) => ({ id: categoryId + '-' + label, label, categoryId, contribution, outcome }))

export function templateInput(template: Pick<Template, 'categoryId'> & Partial<Template>, custom: boolean): EntryInput {
  return { ...entryDefaults(), categoryId: template.categoryId,
    contribution: custom ? template.contribution ?? '' : '', outcome: custom ? template.outcome ?? '' : '' }
}

export function validateTemplate(template: Template): Template {
  const label = bounded(template.label, 'Template name', 200, true)
  return { ...template, label, nameKey: nameKey(label),
    contribution: bounded(template.contribution, 'Default contribution', 20_000),
    outcome: bounded(template.outcome, 'Default outcome', 20_000),
  }
}
