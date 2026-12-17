import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ChevronDown, Link2, Plus, X } from 'lucide-react'
import { displayError, entryDefaults, type Category, type EntryInput, type JournalEntry, type SkillStage } from '../../domain/journal'
import { Dialog } from '../../ui/Dialog'

export function EntryEditor({ item, date, categories, onSave, onClose, seed, onDraft, prompts, quick, resumed }: {
  quick?: boolean; resumed?: boolean; seed?: EntryInput; onDraft?: (input: EntryInput) => Promise<void>; prompts?: { contribution: string; outcome: string };
  item?: JournalEntry; date?: string; categories: Category[]; onSave: (input: EntryInput) => Promise<void>; onClose: () => void
}) {
  const [form, setForm] = useState(() => seed ?? entryDefaults(item, date))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmClose, setConfirmClose] = useState(false)
  const initial = useRef(form)
  const lastSaved = useRef(form)
  const title = useRef<HTMLInputElement>(null)
  const changed = useRef(false)
  const [detailed, setDetailed] = useState(!quick)
  const submitting = useRef(false)
  const [draftStatus, setDraftStatus] = useState(resumed ? 'Draft saved' : '')
  useEffect(() => {
    if (!onDraft || (!changed.current && form === initial.current) || submitting.current) return
    changed.current = true
    setConfirmClose(false)
    let active = true
    setDraftStatus('Saving draft…')
    void onDraft(form).then(() => {
      if (active) { lastSaved.current = form; setDraftStatus('Draft saved') }
    }, failure => {
      if (active) setDraftStatus('Draft could not be saved. ' + displayError(failure))
    })
    return () => { active = false }
  }, [form, onDraft])
  useEffect(() => { if (quick) title.current?.focus() }, [quick])
  const update = <K extends keyof EntryInput>(key: K, value: EntryInput[K]) => setForm(old => ({ ...old, [key]: value }))
  function close() {
    if (confirmClose || form === lastSaved.current) { onClose(); return }
    if (!onDraft) { setConfirmClose(true); return }
    if (submitting.current) return
    submitting.current = true
    setBusy(true)
    void onDraft(form).then(onClose, failure => {
      submitting.current = false
      setBusy(false)
      setDraftStatus('Draft could not be saved. ' + displayError(failure))
      setConfirmClose(true)
    })
  }
  async function save(event: FormEvent) {
    event.preventDefault()
    if (submitting.current) return
    submitting.current = true
    setBusy(true)
    setError('')
    try {
      await onSave(form)
    } catch (failure) {
      setError(displayError(failure))
      setBusy(false)
      submitting.current = false
    }
  }
  function editEvidence(index: number, field: 'label' | 'url' | 'note', value: string) {
    update('evidence', form.evidence.map((row, i) => i === index ? { ...row, [field]: value } : row))
  }
  const extraOpen = Boolean(prompts || resumed || item?.entry.durationMinutes || item?.entry.contribution || item?.entry.outcome || item?.skills.length || item?.evidence.length)
  return <Dialog title={item ? 'Edit entry' : detailed ? 'New entry' : 'Quick Capture'} onClose={close} busy={busy}>
    <form className="dialog-form" onSubmit={save} onInvalidCapture={event => {
      if (event.target instanceof HTMLElement) {
        const details = event.target.closest('details')
        if (details) details.open = true
      }
    }}>
      <fieldset disabled={busy}>
        <label>Title<input ref={title} name="title" required maxLength={200} placeholder="What did you work on or learn?" value={form.title} onChange={event => update('title', event.target.value)} /></label>
        <div className="field-grid">
          <label>Date<input type="date" required min="0001-01-01" max="9999-12-31" value={form.occurredOn} onChange={event => update('occurredOn', event.target.value)} /></label>
          <label>Category<select value={form.categoryId} onChange={event => {
            setForm(old => ({ ...old, categoryId: event.target.value, customCategory: '' }))
          }}>
            {categories.map(category => <option key={category.id} value={category.id}>{category.label}</option>)}
            <option value="">Create a category</option>
          </select></label>
        </div>
        {!form.categoryId && <label>Category name<input required maxLength={200} value={form.customCategory} onChange={event => update('customCategory', event.target.value)} /></label>}
        {form.categoryId === 'projects' && <label className="growth-check"><input type="checkbox" checked={form.projectCompleted} onChange={event => update('projectCompleted', event.target.checked)} /> Project completed</label>}
        {!detailed && <button className="button secondary" type="button" onClick={() => setDetailed(true)}>Add details</button>}
        {detailed && <label>Private notes <span className="optional">Optional</span><textarea rows={3} maxLength={20000} placeholder="What would you like to remember?" value={form.privateReflection} onChange={event => update('privateReflection', event.target.value)} /></label>}
        {detailed && <details className="editor-details" open={extraOpen || undefined}>
          <summary>Contribution, skills and evidence <ChevronDown size={16} /></summary>
          <div className="more-fields">
            <label>Contribution<textarea placeholder={prompts?.contribution} rows={2} maxLength={20000} value={form.contribution} onChange={event => update('contribution', event.target.value)} /></label>
            <label>Outcome<textarea placeholder={prompts?.outcome} rows={2} maxLength={20000} value={form.outcome} onChange={event => update('outcome', event.target.value)} /></label>
            <label>Duration in minutes<input type="number" min={1} max={1440} step={1} value={form.duration} onChange={event => update('duration', event.target.value)} /></label>
            <section aria-label="Skill tags">
              {form.skills.map((skill, index) => <div className="skill-row" key={index}>
                <label>Skill tag {index + 1}<input required={detailed} maxLength={200} value={skill.label} onChange={event => update('skills', form.skills.map((row, i) => i === index ? { ...row, label: event.target.value } : row))} /></label>
                <label>Stage<select value={skill.stage} onChange={event => update('skills', form.skills.map((row, i) => i === index ? { ...row, stage: event.target.value as SkillStage } : row))}>
                  <option value="discovered">Discovered</option><option value="learning">Learned</option><option value="practiced">Practiced</option><option value="applied">Applied</option>
                  {skill.stage === 'demonstrated' && <option value="demonstrated">Demonstrated</option>}
                </select></label>
                <button type="button" className="icon-button" aria-label={'Remove skill ' + (index + 1)} onClick={() => update('skills', form.skills.filter((_, i) => i !== index))}><X size={17} /></button>
              </div>)}
              <button type="button" className="button text-button" disabled={form.skills.length >= 20} onClick={() => update('skills', [...form.skills, { label: '', stage: 'learning' }])}><Plus size={16} /> Add skill</button>
            </section>
            <section aria-label="Evidence">
              {form.evidence.map((row, index) => <div className="evidence-fields" key={index}>
                <div className="flex items-end gap-2"><label className="grow">Evidence label {index + 1}<input required maxLength={200} value={row.label} onChange={event => editEvidence(index, 'label', event.target.value)} /></label>
                <button type="button" className="icon-button" aria-label={'Remove evidence ' + (index + 1)} onClick={() => update('evidence', form.evidence.filter((_, i) => i !== index))}><X size={17} /></button></div>
                <label>Evidence URL {index + 1}<input type="url" maxLength={2048} placeholder="https://…" value={row.url} onChange={event => editEvidence(index, 'url', event.target.value)} /></label>
                <label>Evidence note {index + 1}<textarea rows={2} maxLength={20000} value={row.note} onChange={event => editEvidence(index, 'note', event.target.value)} /></label>
              </div>)}
              <button type="button" className="button text-button" disabled={form.evidence.length >= 20} onClick={() => update('evidence', [...form.evidence, { label: '', url: '', note: '' }])}><Link2 size={16} /> Add evidence</button>
            </section>
          </div>
        </details>}
      </fieldset>
      {draftStatus && <p role="status">{draftStatus}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {confirmClose && <p className="error" role="status">You have unsaved changes. Choose Discard changes to close.</p>}
      <div className="dialog-actions">
        <button type="button" className="button secondary" onClick={close} disabled={busy}>{confirmClose ? 'Discard changes' : onDraft ? 'Close' : 'Cancel'}</button>
        <button className="button primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save entry'}</button>
      </div>
    </form>
  </Dialog>
}
