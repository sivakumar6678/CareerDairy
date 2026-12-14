import { blankRange, filterJournal, goalState, growth, hours, moveDay, moveMonth, monthDays, periodRange } from './growth'
import { evidenceUrl, type JournalEntry } from './journal'
import type { Goal } from './growth'

export type Template = 'resume' | 'project' | 'skill' | 'interview' | 'star' | 'portfolio'
export interface SharingFields { dates: boolean; contribution: boolean; outcome: boolean; skills: boolean; milestones: boolean }
export type ExportFormat = 'txt' | 'md' | 'json' | 'html'
export const templates: Record<Template, string> = {
  resume: 'Resume accomplishments', project: 'Project experience', skill: 'Skill-based experience',
  interview: 'Interview preparation', star: 'STAR stories', portfolio: 'Achievement portfolio',
}

export function professionalDraft(entries: JournalEntry[], goals: Goal[], template: Template, fields: SharingFields, evidenceIds: Set<string>, today: string) {
  const lines = [templates[template]]
  for (const item of entries) {
    const { entry } = item
    lines.push('', entry.title + (fields.dates ? ' — ' + entry.occurredOn : ''))
    if (template === 'star') {
      lines.push('Situation: [Add context you are comfortable sharing]', 'Task: [Add your responsibility]')
      lines.push('Action: ' + (fields.contribution && entry.contribution ? entry.contribution : '[Add your action]'))
      lines.push('Result: ' + (fields.outcome && entry.outcome ? entry.outcome : '[Add your observed result]'))
    } else {
      if (fields.contribution && entry.contribution) lines.push((template === 'resume' ? '• ' : 'Contribution: ') + entry.contribution)
      if (fields.outcome && entry.outcome) lines.push('Outcome: ' + entry.outcome)
      if (template === 'interview') lines.push('Preparation prompt: What did you do, and how would you explain the outcome?')
    }
    if (fields.skills && item.skills.length) lines.push('Skills: ' + item.skills.map(tag => tag.label).join(', '))
    for (const row of item.evidence) {
      if (!evidenceIds.has(row.id) || !row.url) continue
      try { lines.push('Evidence: ' + row.label + ' — ' + evidenceUrl(row.url)) } catch { /* An invalid reference is never included. */ }
    }
  }
  for (const goal of goals) {
    lines.push('', 'Goal: ' + goal.title, 'Status: ' + goalState(goal, today))
    if (fields.dates) lines.push('Target: ' + goal.target)
    if (fields.milestones) lines.push(...goal.steps.map(step => (step.done ? 'Completed: ' : 'Planned: ') + step.title))
  }
  return lines.join('\n')
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]!))

export function serializeShare(text: string, format: ExportFormat) {
  if (format === 'json') return { body: JSON.stringify({ summary: text }, null, 2), mime: 'application/json' }
  if (format === 'md') return {
    body: text.replace(/[\\`*_{}\[\]()<>#+!.|~>-]/g, '\\$&').replace(/^( +)/gm, spaces => spaces.replaceAll(' ', '\u00a0')),
    mime: 'text/markdown',
  }
  if (format === 'html') return {
    body: '<!doctype html>\n<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>CareerDiary professional summary</title><style>body{max-width:760px;margin:2rem auto;padding:0 1rem;color:#203c31;font:16px/1.6 system-ui}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}</style><main><pre>' + escapeHtml(text) + '</pre></main></html>',
    mime: 'text/html',
  }
  return { body: text, mime: 'text/plain' }
}

export function wrapped(journal: JournalEntry[], goals: Goal[], today: string, period: 'week' | 'month' | 'year') {
  const range = periodRange(period, today, blankRange)
  let prior = { from: '', to: '' }
  if (period === 'week' && range.from > '0001-01-07') prior = { from: moveDay(range.from, -7), to: moveDay(range.from, -1) }
  if (period === 'month' && range.from > '0001-01-01') {
    const month = moveMonth(today.slice(0, 7), -1)
    prior = { from: month + '-01', to: monthDays(month).at(-1)! }
  }
  if (period === 'year' && range.from > '0001-01-01') {
    const year = String(Number(today.slice(0, 4)) - 1).padStart(4, '0')
    prior = { from: year + '-01-01', to: year + '-12-31' }
  }
  const result = growth(journal, goals, range, today)
  const before = prior.from ? filterJournal(journal, prior).length : undefined
  const practice = new Map<string, number>()
  for (const item of result.filtered) for (const skill of item.skills) {
    if (['practiced', 'applied', 'demonstrated'].includes(skill.stage)) practice.set(skill.label, (practice.get(skill.label) ?? 0) + 1)
  }
  const top = [...practice].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3)
  const milestones = goals.flatMap(goal => goal.completionHistory.filter(day => day >= range.from && day <= range.to)).length
  const metrics = [
    ['Activities', String(result.filtered.length)], ['Learning time', hours(result.time)], ['Skills explored', String(result.skills.size)],
    ['Projects completed', String(result.projects)], ['Achievements', String(result.achievements)],
    ['Active days', String(result.days.size)], ['Goals completed', String(result.goals)], ['Goal completion milestones', String(milestones)],
  ]
  const difference = before === undefined ? undefined : result.filtered.length - before
  const comparison = difference === undefined ? '' : (difference >= 0 ? '+' : '') + difference + ' recorded activities versus the previous full ' + period + ' (' + before + ').'
  return { range, metrics, comparison, top,
    text: ['Career Wrapped · ' + range.from + ' to ' + range.to, ...metrics.map(([label, value]) => label + ': ' + value),
      ...(top.length ? ['Most practiced: ' + top.map(([label, count]) => label + ' (' + count + ')').join(', ')] : []), ...(comparison ? [comparison] : [])].join('\n') }
}
