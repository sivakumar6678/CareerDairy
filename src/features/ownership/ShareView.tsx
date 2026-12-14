import { useState } from 'react'
import { Share2, Sparkles } from 'lucide-react'
import { blankRange, filterJournal, within, type Range } from '../../domain/growth'
import { professionalDraft, serializeShare, templates, wrapped, type ExportFormat, type SharingFields, type Template } from '../../domain/professional-share'
import { downloadText } from '../../platform/local-export'
import type { Snapshot } from '../growth/types'

const defaultFields: SharingFields = { dates: false, contribution: false, outcome: false, skills: false, milestones: false }
const fieldLabels: Record<keyof SharingFields, string> = {
  dates: 'Dates and targets', contribution: 'Contributions', outcome: 'Recorded outcomes', skills: 'Skill names', milestones: 'Goal milestones',
}

function toggle(items: string[], id: string, checked: boolean) {
  return checked ? [...new Set([...items, id])] : items.filter(item => item !== id)
}

export function ShareView({ data, today, initial }: { data: Snapshot; today: string; initial?: string }) {
  const [template, setTemplate] = useState<Template>('resume')
  const [range, setRange] = useState<Range>(blankRange)
  const [category, setCategory] = useState('')
  const [skill, setSkill] = useState('')
  const [entries, setEntries] = useState<string[]>([])
  const [goals, setGoals] = useState<string[]>([])
  const [evidence, setEvidence] = useState<string[]>([])
  const [fields, setFields] = useState(defaultFields)
  const [draft, setDraft] = useState(initial ?? '')
  const [basis, setBasis] = useState<string>()
  const [format, setFormat] = useState<ExportFormat>('txt')
  const [notice, setNotice] = useState('')
  const invalid = Boolean(range.from && range.to && range.from > range.to)
  const rows = invalid ? [] : filterJournal(data.journal, range, '', category, skill)
  const goalRows = invalid || (category && category !== 'goals') ? [] : data.goals.filter(goal => within(goal.target, range) && (!skill || goal.skillIds.includes(skill)))
  const selected = rows.filter(item => entries.includes(item.entry.id))
  const selectedGoals = goalRows.filter(goal => goals.includes(goal.id))
  const generated = professionalDraft(selected, selectedGoals, template, fields, new Set(evidence), today)
  const stale = basis !== undefined && basis !== generated
  const result = serializeShare(draft, format)
  const canExport = Boolean(draft.trim()) && !stale
  return <>
    <header className="page-heading"><p className="eyebrow"><Share2 size={16} /> Selected information</p><h1>Professional sharing</h1><p>Create a readable summary from selected records. Private reflections and evidence notes stay out of the generated draft.</p></header>
    <div className="growth-columns ownership-columns">
      <section className="panel growth-panel ownership-fields">
        <h2>Choose content</h2>
        <div className="growth-filters">
          <label>Summary template<select value={template} onChange={event => setTemplate(event.target.value as Template)}>{Object.entries(templates).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
          <label>Share category<select value={category} onChange={event => setCategory(event.target.value)}><option value="">All categories</option>{data.categories.map(row => <option key={row.id} value={row.id}>{row.label}</option>)}</select></label>
          <label>Share skill<select value={skill} onChange={event => setSkill(event.target.value)}><option value="">All skills</option>{data.tags.map(row => <option key={row.id} value={row.id}>{row.label}</option>)}</select></label>
          <label>Share from<input type="date" value={range.from} onChange={event => setRange({ ...range, from: event.target.value })} /></label>
          <label>Share to<input type="date" value={range.to} onChange={event => setRange({ ...range, to: event.target.value })} /></label>
        </div>
        {invalid && <p role="alert" className="error">The end date must be on or after the start date.</p>}
        <fieldset className="share-checklist"><legend>Journal entries</legend>
          {rows.length ? rows.map(item => <div key={item.entry.id} className="share-row">
            <label className="growth-check"><input type="checkbox" checked={entries.includes(item.entry.id)} onChange={event => {
              setEntries(toggle(entries, item.entry.id, event.target.checked))
              if (!event.target.checked) setEvidence(evidence.filter(id => !item.evidence.some(row => row.id === id)))
            }} />{item.entry.title} · {item.entry.occurredOn}</label>
            {entries.includes(item.entry.id) && item.evidence.filter(row => row.url).map(row => <label key={row.id} className="growth-check share-evidence">
              <input type="checkbox" checked={evidence.includes(row.id)} onChange={event => setEvidence(toggle(evidence, row.id, event.target.checked))} /> Include link: {row.label}</label>)}
          </div>) : <p className="muted">No entries match these filters.</p>}
        </fieldset>
        {!!goalRows.length && <fieldset className="share-checklist"><legend>Professional goals</legend>{goalRows.map(goal =>
          <label key={goal.id} className="growth-check"><input type="checkbox" checked={goals.includes(goal.id)} onChange={event => setGoals(toggle(goals, goal.id, event.target.checked))} />{goal.title}</label>)}</fieldset>}
        <fieldset><legend>Optional fields</legend>{(Object.keys(fieldLabels) as (keyof SharingFields)[]).map(key => <label key={key} className="growth-check">
          <input type="checkbox" checked={fields[key]} onChange={event => setFields({ ...fields, [key]: event.target.checked })} />{fieldLabels[key]}</label>)}</fieldset>
        <button className="button primary" disabled={!selected.length && !selectedGoals.length} onClick={() => {
          setDraft(generated); setBasis(generated); setNotice('')
        }}>{basis === undefined ? 'Generate summary' : 'Regenerate summary'}</button>
      </section>
      <section className="panel growth-panel ownership-fields">
        <h2>Review and export</h2>
        <p className="muted">Check names, links and any text you edit. Recipients can keep or redistribute copies.</p>
        <label>Editable summary<textarea rows={11} value={draft} onChange={event => setDraft(event.target.value)} /></label>
        {stale && <p role="alert" className="error">The source or selection changed. Regenerate before exporting. Regeneration replaces draft edits.</p>}
        <label>Export format<select value={format} onChange={event => setFormat(event.target.value as ExportFormat)}>
          <option value="txt">Plain text</option><option value="md">Markdown</option><option value="json">JSON</option><option value="html">Printable HTML</option>
        </select></label>
        {canExport && <><h3>Exact export preview</h3><pre className="ownership-preview" aria-label="Exact export preview">{result.body}</pre></>}
        <div className="growth-actions">
          <button className="button secondary" disabled={!canExport} onClick={async () => {
            try { await navigator.clipboard.writeText(result.body); setNotice('Summary copied.') }
            catch { setNotice('Clipboard access was unavailable. You can select the preview or download the summary.') }
          }}>Copy summary</button>
          <button className="button primary" disabled={!canExport} onClick={() => {
            downloadText(result.body, 'careerdiary-summary.' + format, result.mime)
            setNotice('Summary download requested.')
          }}>Download summary</button>
          <button className="button secondary" disabled={!draft} onClick={() => { setDraft(''); setBasis(undefined); setNotice('') }}>Clear draft</button>
        </div>
        {notice && <p role="status" className="notice">{notice}</p>}
      </section>
    </div>
  </>
}

export function WrappedView({ data, today, onShare }: { data: Snapshot; today: string; onShare: (summary: string) => void }) {
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month')
  const summary = wrapped(data.journal, data.goals, today, period)
  return <>
    <header className="panel wrapped-hero"><p className="eyebrow"><Sparkles size={16} /> Your recorded activity</p><h1>Career Wrapped</h1>
      <p>{summary.range.from} to {summary.range.to}</p>
      <label>Wrapped period<select value={period} onChange={event => setPeriod(event.target.value as typeof period)}><option value="week">This week</option><option value="month">This month</option><option value="year">This year</option></select></label>
    </header>
    <div className="metric-grid">{summary.metrics.map(([label, value]) => <div className="panel metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    <div className="growth-columns">
      <section className="panel growth-panel"><h2>Changes over time</h2><p>{summary.comparison || 'No prior comparable period.'}</p>
        <p className="muted">The current period runs through today. The comparison uses the previous full period.</p></section>
      <section className="panel growth-panel"><h2>Most practiced skills</h2>{summary.top.length ? <ul className="meter-list">{summary.top.map(([label, count]) =>
        <li key={label}><span>{label}</span><span>{count} records</span><meter aria-label={label} max={summary.top[0][1]} value={count}>{count}</meter></li>)}</ul> : <p>No practice, applied or demonstrated records in this period.</p>}</section>
    </div>
    <button className="button primary" onClick={() => onShare(summary.text)}>Review Wrapped for sharing</button>
  </>
}
