import { useMemo, useState, type KeyboardEvent } from 'react'
import { ArrowDownRight, CalendarDays, ChartNoAxesCombined, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { blankRange, dayCounts, filterJournal, growth, hours, intensity, monthDays, moveDay, moveMonth, observations, periodRange, weekday, type Range } from '../../domain/growth'
import { formatDay, nameKey, type JournalEntry } from '../../domain/journal'
import type { Snapshot, OpenRecord } from './types'

export function RecordList({ items, open, empty = 'No records in this view.' }: { items: JournalEntry[]; open: OpenRecord; empty?: string }) {
  return items.length ? <ul className="record-list">{items.map(item => <li key={item.entry.id}>
    <button type="button" onClick={() => open(item)}><span><strong>{item.entry.title}</strong><small>{item.category.label} · {item.entry.occurredOn}</small></span><ArrowDownRight size={17} aria-hidden="true" /></button>
  </li>)}</ul> : <p className="muted">{empty}</p>
}

function RangeFields({ value, change }: { value: Range; change: (value: Range) => void }) {
  return <>
    <label>From<input type="date" value={value.from} onChange={event => change({ ...value, from: event.target.value })} /></label>
    <label>To<input type="date" value={value.to} onChange={event => change({ ...value, to: event.target.value })} /></label>
  </>
}

export function SearchView({ data, open, navigate }: { data: Snapshot; open: OpenRecord; navigate: (route: 'goals' | 'skills', id: string) => void }) {
  const [query, setQuery] = useState('')
  const [range, setRange] = useState(blankRange)
  const [category, setCategory] = useState('')
  const [skill, setSkill] = useState('')
  const [limit, setLimit] = useState(40)
  const invalid = Boolean(range.from && range.to && range.from > range.to)
  const results = useMemo(() => invalid ? [] : filterJournal(data.journal, range, query, category, skill), [data.journal, range, query, category, skill, invalid])
  const matches = (value: string) => {
    const normalized = nameKey(value)
    return nameKey(query).split(' ').every(term => normalized.includes(term))
  }
  const goals = invalid || (category && category !== 'goals') ? [] : data.goals.filter(goal =>
    (!skill || goal.skillIds.includes(skill)) && (!range.from || goal.target >= range.from) && (!range.to || goal.target <= range.to) &&
    matches([goal.title, goal.target, ...goal.steps.map(step => step.title), ...data.tags.filter(tag => goal.skillIds.includes(tag.id)).map(tag => tag.label)].join(' ')))
  const tags = category || range.from || range.to || invalid ? [] : data.tags.filter(tag => (!skill || tag.id === skill) && matches(tag.label + ' ' + (tag.group ?? '')))
  return <>
    <header className="page-heading"><p className="eyebrow"><Search size={16} /> Local discovery</p><h1>Find a record</h1><p>Search your entries, notes, evidence and skill tags.</p></header>
    <section className="panel growth-panel">
      <div className="growth-filters" onChange={() => setLimit(40)}>
        <label>Search records<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="A project, skill or evidence link" /></label>
        <label>Category<select value={category} onChange={event => setCategory(event.target.value)}><option value="">All categories</option>{data.categories.map(row => <option key={row.id} value={row.id}>{row.label}</option>)}</select></label>
        <label>Skill<select value={skill} onChange={event => setSkill(event.target.value)}><option value="">All skills</option>{data.tags.map(row => <option key={row.id} value={row.id}>{row.label}</option>)}</select></label>
        <RangeFields value={range} change={setRange} />
      </div>
      <button className="button text-button" onClick={() => { setQuery(''); setRange(blankRange); setCategory(''); setSkill(''); setLimit(40) }}>Clear filters</button>
      {invalid ? <p role="alert" className="error">The end date must be on or after the start date.</p> : <>
        <p role="status" className="muted">{results.length} matching records</p>
        <RecordList items={results.slice(0, limit)} open={open} empty="No matches. Try fewer search terms or clear a filter." />
        {results.length > limit && <button className="button secondary" onClick={() => setLimit(limit + 40)}>Show more records</button>}
        {!!goals.length && <><h3>Matching goals</h3><ul className="record-list">{goals.map(goal => <li key={goal.id}><button onClick={() => navigate('goals', goal.id)}>{goal.title}<small>{goal.target}</small></button></li>)}</ul></>}
        {!!tags.length && <><h3>Matching skills</h3><ul className="record-list">{tags.map(tag => <li key={tag.id}><button onClick={() => navigate('skills', tag.id)}>{tag.label}<small>{tag.group}</small></button></li>)}</ul></>}
      </>}
    </section>
  </>
}

function Bars({ title, rows, unit = 'entries' }: { title: string; rows: { label: string; value: number }[]; unit?: string }) {
  const maximum = Math.max(1, ...rows.map(row => row.value))
  return <section className="panel growth-panel"><h2>{title}</h2>
    {rows.length ? <ul className="meter-list">{rows.map(row => <li key={row.label}>
      <span>{row.label}</span><span>{unit === 'hours' ? hours(row.value) : row.value + ' ' + unit}</span>
      <meter aria-label={row.label} min={0} max={maximum} value={row.value}>{row.value}</meter>
    </li>)}</ul> : <p className="muted">No records for this period.</p>}
  </section>
}

export function GrowthView({ data, today, open }: { data: Snapshot; today: string; open: OpenRecord }) {
  const [period, setPeriod] = useState('month')
  const [custom, setCustom] = useState(blankRange)
  const range = periodRange(period, today, custom)
  const invalid = Boolean(range.from && range.to && range.from > range.to)
  const summary = growth(data.journal, data.goals, range, today)
  const lines = observations(data.journal, data.goals, data.tags, today)
  const metrics = [
    ['Professional activities', summary.filtered.length], ['Recorded learning', hours(summary.time)],
    ['Active days', summary.days.size], ['Skills explored', summary.skills.size], ['Skills practiced', summary.practice],
    ['Completed projects', summary.projects], ['Recorded achievements', summary.achievements], ['Completed goals', summary.goals],
    ['Current streak', summary.current + (summary.current === 1 ? ' day' : ' days')],
    ['Longest streak', summary.longest + (summary.longest === 1 ? ' day' : ' days')],
  ]
  const months = new Set(summary.periods.keys())
  for (let cursor = range.from.slice(0, 7), n = 0; cursor && cursor <= range.to.slice(0, 7) && n < 24; n++) {
    months.add(cursor)
    const next = moveMonth(cursor, 1)
    if (next === cursor) break
    cursor = next
  }
  const trend = [...months].sort().slice(-24).map(month => ({
    label: formatDay(month + '-01', { month: 'short', year: 'numeric' }),
    trend: summary.periods.get(month) ?? { count: 0, time: 0 },
  }))
  return <>
    <header className="page-heading"><p className="eyebrow"><ChartNoAxesCombined size={16} /> Professional growth</p><h1>Growth dashboard</h1><p>Review what you recorded and where you invested your time.</p></header>
    <section className="panel growth-panel">
      <div className="growth-filters"><label>Period<select value={period} onChange={event => setPeriod(event.target.value)}>
        <option value="week">This week</option><option value="month">This month</option><option value="year">This year</option><option value="all">All time</option><option value="custom">Custom range</option>
      </select></label>{period === 'custom' && <RangeFields value={custom} change={setCustom} />}</div>
    </section>
    {invalid ? <p role="alert" className="error">The end date must be on or after the start date.</p> : <>
      <div className="metric-grid">{metrics.map(([label, value]) => <div className="panel metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      <p className="muted">Time totals use Learning entries with a duration. Per-skill totals can overlap on entries tagged with multiple skills.</p>
      <div className="growth-columns">
        <Bars title="Monthly activity" rows={trend.map(row => ({ label: row.label, value: row.trend.count }))} />
        <Bars title="Monthly learning time" unit="hours" rows={trend.map(row => ({ label: row.label, value: row.trend.time }))} />
        <Bars title="Category distribution" rows={[...summary.categories].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }))} />
        <Bars title="Learning time by skill" unit="hours" rows={[...summary.skills.values()].sort((a, b) => b.minutes - a.minutes).map(row => ({ label: row.label, value: row.minutes }))} />
      </div>
      <div className="growth-columns">
        <section className="panel growth-panel"><h2>Recent activities</h2><RecordList items={summary.filtered.slice(0, 6)} open={open} /></section>
        <section className="panel growth-panel"><h2>Current observations</h2><p className="muted">Based on recorded activities and dates.</p>
          {lines.length ? <ul className="insight-list">{lines.map(line => <li key={line}>{line}</li>)}</ul> : <p className="muted">Record an activity or add a goal to see observations here.</p>}
        </section>
      </div>
    </>}
  </>
}

const months = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))
const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function CalendarView({ data, today, open, add }: { data: Snapshot; today: string; open: OpenRecord; add: (day: string) => void }) {
  const [selection, setSelection] = useState<string>()
  const selected = selection ?? today
  const month = selected.slice(0, 7)
  const year = month.slice(0, 4)
  const counts = useMemo(() => dayCounts(data.journal), [data.journal])
  const days = monthDays(month)
  const yearDays = months.flatMap(value => monthDays(year + '-' + value))
  const start = (weekday(yearDays[0]) + 6) % 7
  function changeMonth(next: string) { setSelection(next + '-01') }
  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, day: string, heat: boolean) {
    const shifts: Record<string, number> = { ArrowLeft: heat ? -7 : -1, ArrowRight: heat ? 7 : 1, ArrowUp: heat ? -1 : -7, ArrowDown: heat ? 1 : 7 }
    const delta = shifts[event.key]
    if (!delta) return
    event.preventDefault()
    const next = moveDay(day, delta)
    if (!next) return
    const grid = event.currentTarget.parentElement
    setSelection(next)
    requestAnimationFrame(() => grid?.querySelector<HTMLButtonElement>('[data-day="' + next + '"]')?.focus())
  }
  function dateButton(day: string, heat = false) {
    const count = counts.get(day) ?? 0
    return <button key={day} type="button" className={(heat ? 'heat-cell' : 'calendar-day') + ' level-' + intensity(count)}
      aria-label={day + ', ' + count + (count === 1 ? ' activity' : ' activities')}
      aria-current={day === today ? 'date' : undefined} aria-pressed={day === selected} title={day + ' · ' + count}
      data-day={day} tabIndex={day === selected ? 0 : -1} onKeyDown={event => moveFocus(event, day, heat)}
      onClick={() => setSelection(day)}>{!heat && <><span>{Number(day.slice(-2))}</span>{count > 0 && <small>{count}</small>}</>}</button>
  }
  return <>
    <header className="page-heading"><p className="eyebrow"><CalendarDays size={16} /> Activity by date</p><h1>Calendar</h1><p>Explore your professional activity one day at a time.</p></header>
    <div className="growth-columns">
      <section className="panel growth-panel">
        <div className="month-header"><button className="icon-button" aria-label="Previous month" disabled={month === '0001-01'} onClick={() => changeMonth(moveMonth(month, -1))}><ChevronLeft size={18} /></button>
          <h2>{formatDay(days[0], { month: 'long', year: 'numeric' })}</h2>
          <button className="icon-button" aria-label="Next month" disabled={month === '9999-12'} onClick={() => changeMonth(moveMonth(month, 1))}><ChevronRight size={18} /></button></div>
        <div className="growth-filters"><label>Month<input type="month" min="0001-01" max="9999-12" value={month} onChange={event => {
          if (/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(event.target.value)) changeMonth(event.target.value)
        }} /></label><button className="button secondary" onClick={() => setSelection(undefined)}>Today</button></div>
        <div className="calendar-grid">{week.map(day => <span key={day}>{day}</span>)}{Array.from({ length: (weekday(days[0]) + 6) % 7 }, (_, i) => <span key={i} />)}{days.map(day => dateButton(day))}</div>
      </section>
      <section className="panel growth-panel"><h2>{formatDay(selected, { dateStyle: 'long' })}</h2>
        <button className="button secondary" onClick={() => add(selected)}>New entry for this date</button>
        <RecordList items={data.journal.filter(item => item.entry.occurredOn === selected)} open={open} />
      </section>
    </div>
    <section className="panel growth-panel"><div className="month-header">
      <button className="icon-button" aria-label="Previous year" disabled={year === '0001'} onClick={() => changeMonth(moveMonth(month, -12))}><ChevronLeft size={18} /></button>
      <h2>{year} activity heatmap</h2><button className="icon-button" aria-label="Next year" disabled={year === '9999'} onClick={() => changeMonth(moveMonth(month, 12))}><ChevronRight size={18} /></button></div>
      <div className="heat-scroll"><div className="heat-grid">{Array.from({ length: start }, (_, i) => <span key={i} />)}{yearDays.map(day => dateButton(day, true))}</div></div>
      <p className="muted">Intensity bands: 0, 1, 2–3, and 4 or more entries.</p>
    </section>
  </>
}
