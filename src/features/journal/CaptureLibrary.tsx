import { useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import { liveQuery } from 'dexie'
import { repository } from '../../data/journal-db'
import { displayError, type Category } from '../../domain/journal'
import { builtInTemplates, type Draft, type Template } from '../../domain/capture'

export function CaptureLibrary({ categories, epoch, onDraft, onTemplate }: {
  categories: Category[]; epoch?: string; onDraft: (draft: Draft) => void
  onTemplate: (template: (typeof builtInTemplates)[number], custom: boolean) => void
}) {
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [templates, setTemplates] = useState<Template[]>([])
  const [editing, setEditing] = useState<Template>()
  const [error, setError] = useState('')
  const [favorites, setFavorites] = useState<string[]>(() => repositoryFavoriteIds())
  useEffect(() => {
    const sub = liveQuery(() => repository.captureLibrary()).subscribe({ next: rows => { setDrafts(rows.drafts); setTemplates(rows.templates) }, error: failure => setError(displayError(failure)) })
    return () => sub.unsubscribe()
  }, [])
  async function change(run: () => Promise<unknown>) {
    setError('')
    try {
      await run()
    } catch (failure) { setError(displayError(failure)) }
  }
  function favorite(id: string) {
    const template = templates.find(row => row.id === id)
    if (template) { void change(() => repository.saveTemplate({ ...template, favorite: !template.favorite }, epoch)); return }
    const next = favorites.includes(id) ? favorites.filter(value => value !== id) : [...favorites, id]
    try { localStorage.setItem('careerdiary-template-favorites', JSON.stringify(next)); setFavorites(next) }
    catch (failure) { setError(displayError(failure)) }
  }
  const isFavorite = (id: string) => templates.find(row => row.id === id)?.favorite ?? favorites.includes(id)
  return <>
    <div className="page-heading"><div><h1>Templates and drafts</h1><p>Start from a template or resume private unfinished work.</p></div>
      <button className="button secondary" onClick={() => setEditing({ id: crypto.randomUUID(), label: '', nameKey: '', categoryId: 'learning', contribution: '', outcome: '', favorite: false })}>New template</button></div>
    {error && <p className="error" role="alert">{error}</p>}
    {editing && <form className="panel library-card" onSubmit={event => {
      event.preventDefault()
      void change(async () => {
        await repository.saveTemplate(editing, epoch)
        setEditing(undefined)
      })
    }}>
      <label>Template name<input required maxLength={200} value={editing.label} onChange={event => setEditing({ ...editing, label: event.target.value })} /></label>
      <label>Category<select value={editing.categoryId} onChange={event => setEditing({ ...editing, categoryId: event.target.value })}>
        {categories.map(category => <option key={category.id} value={category.id}>{category.label}</option>)}</select></label>
      <label>Default contribution<textarea maxLength={20000} value={editing.contribution} onChange={event => setEditing({ ...editing, contribution: event.target.value })} /></label>
      <label>Default outcome<textarea maxLength={20000} value={editing.outcome} onChange={event => setEditing({ ...editing, outcome: event.target.value })} /></label>
      <button className="button primary">Save template</button> <button type="button" className="button secondary" onClick={() => setEditing(undefined)}>Cancel</button>
    </form>}
    <section className="panel library-card"><h2>Drafts</h2>{!drafts.length && <p>No unfinished entries.</p>}
      {drafts.map(draft => <div className="library-row" key={draft.id}><button className="button secondary" onClick={() => onDraft(draft)}>{draft.input.title || 'Untitled entry'}</button>
        <button className="button text-button" aria-label={'Delete draft ' + (draft.input.title || 'Untitled entry')} onClick={() => {
          if (window.confirm('Delete this unfinished entry?')) void change(() => repository.deleteDraft(draft.id, epoch))
        }}>Delete draft</button></div>)}</section>
    <section className="library-grid" aria-label="Entry templates">
      {[...builtInTemplates, ...templates].sort((a, b) => Number(isFavorite(b.id)) - Number(isFavorite(a.id))).map(template => <article className="panel library-card" key={template.id}>
        <h2>{template.label}</h2>
        <details><summary>Preview template</summary><p>Category · {categories.find(category => category.id === template.categoryId)?.label}</p><p>{template.contribution || 'No contribution default'}</p><p>{template.outcome || 'No outcome default'}</p></details>
        <div className="library-row"><button className="button primary" onClick={() => onTemplate(template, 'nameKey' in template)}>Use template</button>
          <button className="button secondary" aria-label={'Favorite ' + template.label} aria-pressed={isFavorite(template.id)} onClick={() => favorite(template.id)}><Star size={17} fill={isFavorite(template.id) ? 'currentColor' : 'none'} /></button>
          {'nameKey' in template && <><button className="button secondary" onClick={() => setEditing(templates.find(row => row.id === template.id))}>Edit</button>
            <button className="button text-button" onClick={() => {
              if (window.confirm('Delete this custom template?')) void change(() => repository.deleteTemplate(template.id, epoch))
            }}>Delete</button></>}
        </div>
      </article>)}
    </section>
  </>
}

function repositoryFavoriteIds(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('careerdiary-template-favorites') ?? '[]')
    return Array.isArray(value) ? value.filter(item => typeof item === 'string') : []
  } catch { return [] }
}
