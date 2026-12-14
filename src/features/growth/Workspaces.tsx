import { useState, type FormEvent } from 'react'
import { Flag, GitFork, Layers3, Plus, ZoomIn, ZoomOut } from 'lucide-react'
import { repository } from '../../data/journal-db'
import { displayError, formatDay, type EntryLink, type Skill, type SkillStage } from '../../domain/journal'
import { careerMap, goalState, hours, minutes, progress, stages, type Goal, type GoalInput } from '../../domain/growth'
import { Dialog } from '../../ui/Dialog'
import { RecordList } from './RecordViews'
import type { OpenRecord, Snapshot } from './types'

function useWrite() {
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function perform(action: () => Promise<unknown>, success: string) {
    if (busy) return
    setError(''); setMessage(''); setBusy(true)
    try { await action(); setMessage(success); return true }
    catch (failure) { setError(displayError(failure)); return false }
    finally { setBusy(false) }
  }
  return { busy, error, message, perform }
}

function Feedback({ state }: { state: ReturnType<typeof useWrite> }) {
  return <>{state.error && <p className="error" role="alert">{state.error}</p>}{state.message && <p className="notice" role="status">{state.message}</p>}</>
}

function SkillForm({ skill, close, choose }: { skill?: Skill; close: () => void; choose: (id: string) => void }) {
  const [label, setLabel] = useState(skill?.label ?? '')
  const [group, setGroup] = useState(skill?.group ?? '')
  const state = useWrite()
  return <Dialog title={skill ? 'Edit skill' : 'Add skill'} onClose={close} busy={state.busy}><form className="dialog-form" onSubmit={event => {
    event.preventDefault()
    void state.perform(async () => { choose(await repository.saveSkill(label, group, skill)); close() }, 'Skill saved.')
  }}><fieldset disabled={state.busy}>
    <label>Skill name<input required maxLength={200} value={label} onChange={event => setLabel(event.target.value)} /></label>
    <label>Group<input maxLength={200} value={group} onChange={event => setGroup(event.target.value)} placeholder="For example, Frontend" /></label>
  </fieldset><Feedback state={state} /><div className="dialog-actions"><button className="button primary" disabled={state.busy}>Save skill</button></div></form></Dialog>
}

function SkillAssociation({ data, skill }: { data: Snapshot; skill: Skill }) {
  const [record, setRecord] = useState('')
  const [stage, setStage] = useState<SkillStage>('practiced')
  const [evidence, setEvidence] = useState('')
  const state = useWrite()
  const selected = data.journal.find(item => item.entry.id === record)
  const assigned = selected?.skills.find(tag => tag.id === skill.id)
  function select(id: string) {
    const item = data.journal.find(row => row.entry.id === id)
    setStage(item?.skills.find(row => row.id === skill.id)?.stage ?? 'practiced')
    setEvidence(item?.evidence.find(row => row.skillIds.includes(skill.id))?.id ?? '')
    setRecord(id)
  }
  return <form onSubmit={event => { event.preventDefault(); void state.perform(() => repository.associateSkill(record, skill.id, stage, evidence), 'Skill association saved.') }}>
    <fieldset disabled={state.busy} className="growth-filters">
      <label>Journal record<select required value={record} onChange={event => select(event.target.value)}><option value="">Choose a record</option>{data.journal.map(item => <option key={item.entry.id} value={item.entry.id}>{item.entry.title} · {item.entry.occurredOn}</option>)}</select></label>
      <label>Declared stage<select value={stage} onChange={event => setStage(event.target.value as SkillStage)}>{Object.entries(stages).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label>Supporting evidence<select value={evidence} onChange={event => setEvidence(event.target.value)} required={stage === 'demonstrated'}><option value="">No evidence selected</option>{selected?.evidence.map(row => <option key={row.id} value={row.id}>{row.label}</option>)}</select></label>
    </fieldset>
    <div className="growth-actions"><button className="button primary" disabled={state.busy || !selected}>Save association</button>
      {assigned && <button className="button text-danger" type="button" disabled={state.busy} onClick={() => void state.perform(() => repository.associateSkill(record, skill.id, ''), 'Association removed.')}>Remove association</button>}</div>
    <Feedback state={state} />
  </form>
}

export function SkillsView({ data, open, initial = '' }: { data: Snapshot; open: OpenRecord; initial?: string }) {
  const [selected, setSelected] = useState(initial)
  const [filter, setFilter] = useState('')
  const [editing, setEditing] = useState<Skill | 'new'>()
  const skill = data.tags.find(tag => tag.id === selected) ?? data.tags[0]
  const records = skill ? data.journal.filter(item => item.skills.some(tag => tag.id === skill.id)) : []
  const grouped = Object.entries(data.tags.reduce<Record<string, Skill[]>>((groups, row) => {
    if (!filter || row.group === filter) (groups[row.group || 'Ungrouped'] ??= []).push(row)
    return groups
  }, Object.create(null))).sort(([a], [b]) => a.localeCompare(b))
  return <>
    <header className="page-heading journal-heading"><div><p className="eyebrow"><Layers3 size={16} /> Evidence-based development</p><h1>Skills</h1><p>Connect declared progression to the records that support it.</p></div>
      <button className="button primary" onClick={() => setEditing('new')}><Plus size={17} /> Add skill</button></header>
    <div className="workspace-layout">
      <section className="panel growth-panel"><h2>Skill library</h2>
        <label>Skill group<select value={filter} onChange={event => setFilter(event.target.value)}><option value="">All groups</option>{[...new Set(data.tags.flatMap(row => row.group || []))].sort().map(group => <option key={group}>{group}</option>)}</select></label>
        {grouped.length ? grouped.map(([group, rows]) => <section key={group}><h3>{group}</h3><div className="choice-list">{rows.sort((a, b) => a.label.localeCompare(b.label)).map(row =>
          <button className="button secondary" aria-pressed={skill?.id === row.id} key={row.id} onClick={() => setSelected(row.id)}>{row.label}</button>)}</div></section>) : <p className="muted">Add a skill here or tag a journal entry to begin.</p>}
      </section>
      {skill && <div className="growth-stack">
        <section className="panel growth-panel"><div className="section-actions"><h2>{skill.label}</h2><button className="button secondary" onClick={() => setEditing(skill)}>Edit skill</button></div>
          <p>{records.length} linked records · {hours(records.reduce((total, item) => total + minutes(item), 0))} recorded learning</p>
          <p className="muted">Progression labels are your declarations. Evidence is the reference you chose for that record.</p>
          <SkillAssociation key={skill.id} data={data} skill={skill} />
        </section>
        <section className="panel growth-panel"><h2>Skill journey</h2>
          {!records.length && <p className="muted">Link a journal record to start this journey.</p>}
          <ol className="journey">{records.map(item => <li key={item.entry.id}>
            <time dateTime={item.entry.occurredOn}>{item.entry.occurredOn}</time>
            <div><button className="source-link" onClick={() => open(item)}>{item.entry.title}</button>
              <p>{item.category.label} · {stages[item.skills.find(tag => tag.id === skill.id)!.stage]}</p>
              {item.evidence.filter(row => row.skillIds.includes(skill.id)).map(row => <p className="muted" key={row.id}>Evidence: {row.label}</p>)}</div>
          </li>)}</ol>
        </section>
      </div>}
    </div>
    {editing && <SkillForm skill={editing === 'new' ? undefined : editing} close={() => setEditing(undefined)} choose={setSelected} />}
  </>
}

function GoalForm({ goal, data, today, close }: { goal?: Goal; data: Snapshot; today: string; close: () => void }) {
  const [draft, setDraft] = useState<GoalInput>(goal ?? { title: '', horizon: 'short', target: today, started: false, skillIds: [], entryIds: [], steps: [] })
  const state = useWrite()
  const field = <K extends keyof GoalInput>(key: K, value: GoalInput[K]) => setDraft(old => ({ ...old, [key]: value }))
  return <Dialog title={goal ? 'Edit goal' : 'New goal'} onClose={close} busy={state.busy}><form className="dialog-form" onSubmit={event => {
    event.preventDefault()
    void state.perform(async () => { await repository.saveGoal(draft, goal); close() }, 'Goal saved.')
  }}>
    <fieldset disabled={state.busy}>
      <label>Goal title<input required maxLength={200} value={draft.title} onChange={event => field('title', event.target.value)} /></label>
      <div className="field-grid"><label>Horizon<select value={draft.horizon} onChange={event => field('horizon', event.target.value as GoalInput['horizon'])}><option value="short">Short-term</option><option value="long">Long-term</option></select></label>
        <label>Target date<input type="date" required value={draft.target} onChange={event => field('target', event.target.value)} /></label></div>
      <label className="growth-check"><input type="checkbox" checked={draft.started} onChange={event => field('started', event.target.checked)} /> Work has started</label>
      <div className="goal-steps">{draft.steps.map((step, index) => <div className="goal-step" key={step.id}>
        <label className="growth-check"><input type="checkbox" aria-label={'Complete milestone ' + (index + 1)} checked={step.done} onChange={event => field('steps', draft.steps.map(row => row.id === step.id ? { ...row, done: event.target.checked } : row))} /> Done</label>
        <label>Milestone {index + 1}<input required maxLength={200} value={step.title} onChange={event => field('steps', draft.steps.map(row => row.id === step.id ? { ...row, title: event.target.value } : row))} /></label>
        <button type="button" className="button text-danger" aria-label={'Remove milestone ' + (index + 1)} onClick={() => field('steps', draft.steps.filter(row => row.id !== step.id))}>Remove</button>
      </div>)}</div>
      <button className="button secondary" type="button" disabled={draft.steps.length >= 40} onClick={() => field('steps', [...draft.steps, { id: crypto.randomUUID(), title: '', done: false }])}>Add milestone</button>
      <label>Associated skills<select multiple value={draft.skillIds} onChange={event => field('skillIds', Array.from(event.target.selectedOptions, option => option.value))}>{data.tags.map(skill => <option key={skill.id} value={skill.id}>{skill.label}</option>)}</select></label>
      <label>Associated journal entries<select multiple value={draft.entryIds} onChange={event => field('entryIds', Array.from(event.target.selectedOptions, option => option.value))}>{data.journal.map(item => <option key={item.entry.id} value={item.entry.id}>{item.entry.title} · {item.entry.occurredOn}</option>)}</select></label>
    </fieldset><Feedback state={state} />
    <div className="dialog-actions"><button className="button primary" disabled={state.busy}>Save goal</button></div>
  </form></Dialog>
}

export function GoalsView({ data, today, open, initial }: { data: Snapshot; today: string; open: OpenRecord; initial?: string }) {
  const [editing, setEditing] = useState<Goal | 'new' | undefined>(() => data.goals.find(goal => goal.id === initial))
  const [deleting, setDeleting] = useState<Goal>()
  const state = useWrite()
  return <>
    <header className="page-heading journal-heading"><div><p className="eyebrow"><Flag size={16} /> Professional direction</p><h1>Goals</h1><p>Break a goal into milestones and keep the records that support it.</p></div>
      <button className="button primary" onClick={() => setEditing('new')}><Plus size={17} /> New goal</button></header>
    <div className="growth-columns">{[...data.goals].sort((a, b) => a.target.localeCompare(b.target)).map(goal => <article className="panel growth-panel" key={goal.id}>
      <div className="section-actions"><h2>{goal.title}</h2><span className="badge">{goalState(goal, today)}</span></div>
      <p className="muted">{goal.horizon === 'short' ? 'Short-term' : 'Long-term'} · Due {formatDay(goal.target, { dateStyle: 'medium' })}</p>
      <label>Milestone progress · {progress(goal)}% <progress value={progress(goal)} max={100} /></label>
      {!!goal.steps.length && <ul className="insight-list">{goal.steps.map(step => <li key={step.id}><label className="growth-check"><input type="checkbox" checked={step.done} disabled={state.busy} onChange={event => {
        const done = event.target.checked
        void state.perform(() => repository.saveGoal({ ...goal, steps: goal.steps.map(row => row.id === step.id ? { ...row, done } : row) }, goal), 'Milestone updated.')
      }} />{step.title}</label></li>)}</ul>}
      {!!goal.skillIds.length && <div className="tag-list">{data.tags.filter(row => goal.skillIds.includes(row.id)).map(row => <span key={row.id}>{row.label}</span>)}</div>}
      {!!goal.entryIds.length && <RecordList items={data.journal.filter(item => goal.entryIds.includes(item.entry.id))} open={open} />}
      {!!goal.completionHistory.length && <p className="muted">Completion history: {goal.completionHistory.join(', ')}</p>}
      <div className="growth-actions"><button className="button secondary" onClick={() => setEditing(goal)}>Edit goal</button>
        <button className="button text-danger" onClick={() => setDeleting(goal)}>Delete goal</button></div>
    </article>)}</div>
    {!data.goals.length && <section className="panel growth-panel"><h2>No goals yet</h2><p>Add your first goal and give it a milestone you can check off.</p></section>}
    {!deleting && <Feedback state={state} />}
    {editing && <GoalForm goal={editing === 'new' ? undefined : editing} data={data} today={today} close={() => setEditing(undefined)} />}
    {deleting && <Dialog title="Delete goal?" onClose={() => setDeleting(undefined)} busy={state.busy}><div className="dialog-form"><p>Delete {deleting.title} and its milestones? Associated journal entries and skills remain in your diary.</p><Feedback state={state} /><div className="dialog-actions">
      <button className="button danger" disabled={state.busy} onClick={() => void state.perform(async () => { await repository.deleteGoal(deleting); setDeleting(undefined) }, 'Goal deleted.')}>Confirm deletion</button>
    </div></div></Dialog>}
  </>
}

function LinkEditor({ data }: { data: Snapshot }) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [kind, setKind] = useState<EntryLink['kind']>('related')
  const state = useWrite()
  function save(event: FormEvent) {
    event.preventDefault()
    void state.perform(() => repository.setLink(from, to, kind), 'Relationship saved.')
  }
  return <section className="panel growth-panel"><h2>Connect journal records</h2><form onSubmit={save}>
    <fieldset className="growth-filters" disabled={state.busy}>
      <label>From record<select required value={from} onChange={event => setFrom(event.target.value)}><option value="">Choose a record</option>{data.journal.map(item => <option key={item.entry.id} value={item.entry.id}>{item.entry.title}</option>)}</select></label>
      <label>Relationship<select value={kind} onChange={event => setKind(event.target.value as EntryLink['kind'])}><option value="related">Related to</option><option value="supports">Supports</option></select></label>
      <label>To record<select required value={to} onChange={event => setTo(event.target.value)}><option value="">Choose a record</option>{data.journal.filter(item => item.entry.id !== from).map(item => <option key={item.entry.id} value={item.entry.id}>{item.entry.title}</option>)}</select></label>
    </fieldset><button className="button primary" disabled={state.busy || !from || !to || from === to}>Save relationship</button>
  </form><Feedback state={state} />
    {!!data.links.length && <details><summary>Manage explicit relationships</summary><ul className="insight-list">{data.links.map(link =>
      <li key={JSON.stringify(link)}>{data.journal.find(item => item.entry.id === link.fromId)?.entry.title} {link.kind === 'related' ? 'relates to' : 'supports'} {data.journal.find(item => item.entry.id === link.toId)?.entry.title}
        <button className="button text-danger" disabled={state.busy} onClick={() => void state.perform(() => repository.setLink(link.fromId, link.toId, link.kind, true), 'Relationship removed.')}>Remove</button></li>)}</ul></details>}
  </section>
}

export function MapView({ data, open, navigate }: { data: Snapshot; open: OpenRecord; navigate: (route: 'goals' | 'skills', id: string) => void }) {
  const [focus, setFocus] = useState('')
  const [selected, setSelected] = useState('')
  const [category, setCategory] = useState('')
  const [zoom, setZoom] = useState(1)
  const map = careerMap(data.journal, data.tags, data.links, data.goals, focus, category)
  const root = map.nodes[0]
  const active = map.nodes.find(node => node.id === selected) ?? root
  const neighbors = active ? map.edges.flatMap(edge => edge.from === active.id ? [edge.to] : edge.to === active.id ? [edge.from] : []) : []
  const selectedRecord = data.journal.find(item => item.entry.id === active?.id)
  const positions = new Map(map.nodes.map((node, index) => {
    if (index === 0) return [node.id, { x: 340, y: 194 }]
    const ring = Math.ceil(index / 12)
    const angle = ((index - 1) % 12) * Math.PI / 6 - Math.PI / 2 + (ring - 1) * Math.PI / 12
    return [node.id, { x: 340 + Math.cos(angle) * (ring === 1 ? 155 : 278), y: 194 + Math.sin(angle) * (ring === 1 ? 105 : 157) }]
  }))
  function refocus(id: string) { setFocus(id); setSelected('') }
  return <>
    <header className="page-heading"><p className="eyebrow"><GitFork size={16} /> Career relationships</p><h1>Knowledge map</h1><p>Follow links you made between journal records, skills and goals.</p></header>
    <div className="growth-columns map-layout">
      <section className="panel growth-panel map-panel"><div className="growth-filters">
        <label>Focus node<select value={root?.id ?? ''} onChange={event => refocus(event.target.value)}><option value="" disabled>Choose a node</option>{map.catalog.map(node => <option key={node.id} value={node.id}>{node.label} · {node.kind}</option>)}</select></label>
        <label>Record category<select value={category} onChange={event => setCategory(event.target.value)}><option value="">All categories</option>{data.categories.map(row => <option key={row.id} value={row.id}>{row.label}</option>)}</select></label>
      </div>
      {root ? <>
        <div className="map-tools"><button className="icon-button" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom(value => value - .25)}><ZoomOut size={19} /></button><span>{Math.round(zoom * 100)}%</span><button className="icon-button" aria-label="Zoom in" disabled={zoom >= 2} onClick={() => setZoom(value => value + .25)}><ZoomIn size={19} /></button></div>
        <div className="map-scroll"><svg aria-hidden="true" viewBox="0 0 680 388" style={{ width: (zoom * 100) + '%', minWidth: 480 * zoom }}>
          {map.edges.map(edge => {
            const from = positions.get(edge.from)!
            const to = positions.get(edge.to)!
            return <line key={JSON.stringify(edge)} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className={active && [edge.from, edge.to].includes(active.id) ? 'map-edge active' : 'map-edge'} />
          })}
          {map.nodes.map(node => {
            const point = positions.get(node.id)!
            return <g key={node.id} role="presentation" className={'map-node ' + (active?.id === node.id ? 'active' : '')} onClick={() => setSelected(node.id)}>
              <title>{node.label} · {node.kind}</title><circle cx={point.x} cy={point.y} r={node.id === root.id ? 20 : 13} />
              <text x={point.x} y={point.y + 34} textAnchor="middle">{node.label.length > 17 ? node.label.slice(0, 15) + '…' : node.label}</text>
            </g>
          })}
        </svg></div>
        {map.omitted > 0 && <p className="muted">{map.omitted} additional nodes omitted. Change focus to explore them.</p>}
        <details><summary>Browse visible nodes</summary><div className="choice-list">{map.nodes.map(node => <button className="button secondary" key={node.id} aria-pressed={active?.id === node.id} onClick={() => setSelected(node.id)}>{node.label} · {node.kind}</button>)}</div></details>
      </> : <p className="muted">Add a record, skill or goal to populate the map.</p>}
      </section>
      <section className="panel growth-panel"><h2>{active?.label ?? 'Related records'}</h2>
        {active && <><p className="muted">{active.kind}</p><div className="growth-actions">
          <button className="button secondary" onClick={() => refocus(active.id)}>Focus here</button>
          {selectedRecord && <button className="button secondary" onClick={() => open(selectedRecord)}>Open journal record</button>}
          {data.goals.some(row => row.id === active.id) && <button className="button secondary" onClick={() => navigate('goals', active.id)}>Open goal</button>}
          {data.tags.some(row => row.id === active.id) && <button className="button secondary" onClick={() => navigate('skills', active.id)}>Open skill</button>}
        </div></>}
        {active && !!neighbors.length && <ul className="insight-list">{map.edges.filter(edge => edge.from === active.id || edge.to === active.id).map(edge => {
          const outgoing = edge.from === active.id
          const id = outgoing ? edge.to : edge.from
          const label = edge.kind === 'supports' ? (outgoing ? 'Supports' : 'Supported by') : edge.kind === 'related' ? 'Related to' : edge.kind === 'skill' ? 'Skill association' : 'Goal association'
          return <li key={JSON.stringify(edge)}>{label}: <button className="source-link" onClick={() => setSelected(id)}>{map.nodes.find(node => node.id === id)?.label}</button></li>
        })}</ul>}
        <RecordList items={data.journal.filter(item => neighbors.includes(item.entry.id))} open={open} empty="No connected journal records in this view." />
        <div className="choice-list">{map.nodes.filter(node => neighbors.includes(node.id) && (node.kind === 'Goal' || node.kind === 'Skill')).map(node =>
          <button key={node.id} className="button secondary" onClick={() => setSelected(node.id)}>{node.label} · {node.kind}</button>)}</div>
      </section>
    </div>
    <LinkEditor data={data} />
  </>
}
