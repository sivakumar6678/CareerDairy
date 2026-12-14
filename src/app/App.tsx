import { useEffect, useState } from 'react'
import { liveQuery } from 'dexie'
import {
  ArrowDownToLine, ArrowRight, BookOpen, CalendarDays, Clock3, ExternalLink,
  Feather, LockKeyhole, NotebookPen, Pencil, Plus, ShieldCheck, Trash2, UserRound, ChartNoAxesCombined, Flag, GitFork, Layers3, Search,
} from 'lucide-react'
import { repository, type JournalRepository } from '../data/journal-db'
import { displayError, evidenceUrl, formatDay, localDay, type JournalEntry } from '../domain/journal'
import { CalendarView, GrowthView, SearchView } from '../features/growth/RecordViews'
import { GoalsView, MapView, SkillsView } from '../features/growth/Workspaces'
import { EntryEditor } from '../features/journal/EntryEditor'
import { ProfilePage } from '../features/profile/ProfilePage'
import { Dialog } from '../ui/Dialog'
import { usePwa } from '../platform/pwa'

type Snapshot = Awaited<ReturnType<JournalRepository['snapshot']>>
type Route = typeof links[number]['id']
type Overlay = { type: 'new'; date?: string } | { type: 'detail' | 'edit' | 'delete'; item: JournalEntry }

const links = [
  { id: 'journal', label: 'Journal', icon: BookOpen },
  { id: 'growth', label: 'Growth', icon: ChartNoAxesCombined },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'skills', label: 'Skills', icon: Layers3 },
  { id: 'map', label: 'Knowledge map', icon: GitFork },
  { id: 'goals', label: 'Goals', icon: Flag },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'device', label: 'Data & privacy', icon: ShieldCheck },
] as const

function currentRoute(): Route {
  return links.find(link => window.location.hash === '#/' + link.id)?.id ?? 'journal'
}

export function App() {
  const [route, setRoute] = useState(currentRoute)
  const [destination, setDestination] = useState<{ route: 'goals' | 'skills'; id: string }>()
  const [today, setToday] = useState(localDay)
  const [snapshot, setSnapshot] = useState<Snapshot>()
  const [storageError, setStorageError] = useState('')
  const [retry, setRetry] = useState(0)
  const [overlay, setOverlay] = useState<Overlay>()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const [persistence, setPersistence] = useState('')
  const pwa = usePwa()

  useEffect(() => {
    const refresh = () => setToday(localDay())
    const timer = window.setInterval(refresh, 30_000)
    window.addEventListener('focus', refresh)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [])
  useEffect(() => {
    const change = () => { setRoute(currentRoute()); setNotice(''); setActionError('') }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    const observer = liveQuery(() => repository.snapshot()).subscribe({
      next: value => { setSnapshot(value); setStorageError('') },
      error: error => setStorageError(displayError(error)),
    })
    return () => observer.unsubscribe()
  }, [retry])

  function close() { setOverlay(undefined); setActionError('') }
  function show(next: Overlay) { setOverlay(next); setActionError(''); setNotice('') }
  const openRecord = (item: JournalEntry) => show({ type: 'detail', item })
  function navigate(route: 'goals' | 'skills', id: string) {
    setDestination({ route, id })
    window.location.hash = '#/' + route
  }

  async function deleteEntry(item: JournalEntry) {
    setBusy(true)
    setActionError('')
    try {
      await repository.deleteEntry(item.entry)
      close()
      setNotice('Entry deleted.')
    } catch (error) { setActionError(displayError(error)) }
    finally { setBusy(false) }
  }

  async function skipWelcome() {
    setBusy(true)
    setActionError('')
    try { await repository.finishWelcome() }
    catch (error) { setActionError(displayError(error)) }
    finally { setBusy(false) }
  }

  async function protectStorage() {
    try {
      const granted = await navigator.storage?.persist?.()
      setPersistence(granted ? 'This browser granted persistent storage.' : 'This browser did not grant persistent storage.')
    } catch { setPersistence('Storage persistence could not be requested.') }
  }

  return <div className="app-shell">
    <a href="#main-content" className="skip-link" onClick={event => {
      event.preventDefault()
      document.getElementById('main-content')?.focus()
    }}>Skip to content</a>
    <aside className="sidebar">
      <a className="brand" href="#/journal" aria-label="CareerDiary home">
        <span className="brand-mark"><BookOpen size={21} /></span><span>Career<span className="brand-accent">Diary</span></span>
      </a>
      <nav aria-label="Main navigation" className="navigation">
        {links.map(({ id, label, icon: Icon }) => <a key={id} href={'#/' + id} onClick={() => setDestination(undefined)} aria-current={route === id ? 'page' : undefined}>
          <Icon size={19} /><span>{label}</span>
        </a>)}
      </nav>
      <div className="sidebar-foot">
        <div className="privacy-stamp"><LockKeyhole size={15} /> Stored on this device</div>
        {snapshot?.profile?.displayName && <a className="profile-chip" href="#/profile"><UserRound size={16} /><span>{snapshot.profile.displayName}</span></a>}
      </div>
    </aside>
    <main id="main-content" tabIndex={-1} className="main">
      <div className="main-inner">
        <div className="utility">
          <span className="offline-label" role="status"><span className={pwa.ready ? 'status-dot ready' : 'status-dot'} />{pwa.ready ? 'Ready offline' : 'Offline setup pending'}</span>
          {pwa.canInstall && <button className="button secondary small" onClick={() => void pwa.install().catch(() => setNotice('Use your browser menu to install CareerDiary.'))}><ArrowDownToLine size={16} /> Install</button>}
          {pwa.updateAvailable && !overlay && route !== 'profile' && <button className="button secondary small" onClick={() => void pwa.updateServiceWorker(true).catch(() => setNotice('The update could not be applied. Try again when connected.'))}>Apply update</button>}
        </div>
        {notice && <p className="notice" role="status">{notice}</p>}
        {storageError ? <div className="panel state-panel" role="alert"><h1>Journal unavailable</h1><p>{storageError}</p><button className="button primary" onClick={() => { setStorageError(''); setSnapshot(undefined); setRetry(value => value + 1) }}>Retry storage</button></div>
          : !snapshot ? <div className="panel state-panel" role="status" aria-busy="true">Opening your journal…</div>
          : route === 'growth' ? <GrowthView data={snapshot} today={today} open={openRecord} />
          : route === 'calendar' ? <CalendarView data={snapshot} today={today} open={openRecord} add={date => show({ type: 'new', date })} />
          : route === 'skills' ? <SkillsView data={snapshot} open={openRecord} initial={destination?.route === route ? destination.id : undefined} />
          : route === 'map' ? <MapView data={snapshot} open={openRecord} navigate={navigate} />
          : route === 'goals' ? <GoalsView data={snapshot} today={today} open={openRecord} initial={destination?.route === route ? destination.id : undefined} />
          : route === 'search' ? <SearchView data={snapshot} open={openRecord} navigate={navigate} />
          : route === 'profile' ? <ProfilePage profile={snapshot.profile} onSave={async profile => {
            await repository.saveProfile(profile)
            setNotice('Profile saved on this device.')
          }} />
          : route === 'device' ? <>
            <div className="page-heading"><p className="eyebrow"><ShieldCheck size={15} /> Your device</p><h1>Data & privacy</h1><p>Understand where your diary lives and how offline access works.</p></div>
            <section className="panel device-panel"><h2>Local storage</h2><p>CareerDiary saves your entries in this browser profile. The live diary is not encrypted by CareerDiary. Someone with access to this browser profile or device may be able to read it.</p><p>Clearing site data, losing the device, or switching browsers or website addresses can make entries unavailable. Encrypted backups are planned for a later milestone.</p>
            {typeof navigator.storage?.persist === 'function' && <button className="button secondary" onClick={() => void protectStorage()}>Request persistent storage</button>}
            {persistence && <p role="status">{persistence}</p>}</section>
            <section className="panel device-panel"><h2>Install and use offline</h2><p>Wait for Ready offline after the first online visit. If supported, use Install or your browser’s install or Add to Home Screen menu.</p></section>
          </>
          : <>
            {!snapshot.welcomed && <section className="welcome panel" aria-labelledby="welcome-title">
              <div className="welcome-copy"><span className="welcome-icon"><Feather size={20} /></span><h2 id="welcome-title">Welcome to CareerDiary</h2><p>Start a private record of what you’re learning, building and working toward.</p>
                <div className="welcome-actions"><a className="button primary" href="#/profile">Create local profile <ArrowRight size={16} /></a><button type="button" className="button text-button" disabled={busy} onClick={() => void skipWelcome()}>Skip for now</button></div>
                {actionError && !overlay && <p role="alert" className="error">{actionError}</p>}
              </div>
            </section>}
            <div className="page-heading journal-heading">
              <div><p className="eyebrow"><CalendarDays size={15} /> Professional timeline</p><h1>Your journal</h1><p>Record the work, decisions and lessons you want to remember.</p></div>
              <button className="button primary" onClick={() => show({ type: 'new' })}><Plus size={19} /> New entry</button>
            </div>
            {snapshot.journal.length ? <Timeline items={snapshot.journal} onOpen={item => show({ type: 'detail', item })} />
              : <section className="panel empty-state"><span className="empty-icon"><NotebookPen size={25} /></span><h2>Your journal is empty</h2><p>Start with a recent project, a skill you practiced, or a lesson worth keeping.</p></section>}
          </>}
        {snapshot && overlay && (overlay.type === 'new' || overlay.type === 'edit') && <EntryEditor
          date={overlay.type === 'new' ? overlay.date : undefined}
          item={overlay.type === 'edit' ? overlay.item : undefined} categories={snapshot.categories} onClose={close}
          onSave={async input => {
            await repository.saveEntry(input, overlay.type === 'edit' ? overlay.item.entry : undefined)
            close()
            setNotice('Entry saved on this device.')
          }} />}
        {overlay?.type === 'detail' && <EntryDetail key={overlay.item.entry.id} item={overlay.item} onClose={close}
          onEdit={() => show({ type: 'edit', item: overlay.item })} onDelete={() => show({ type: 'delete', item: overlay.item })} />}
        {overlay?.type === 'delete' && <Dialog title="Delete entry?" onClose={close} busy={busy} compact>
          <div className="dialog-form">
            <p>“{overlay.item.entry.title}” and its evidence links will be removed from this diary. This cannot be undone.</p>
            {actionError && <p role="alert" className="error">{actionError}</p>}
            <div className="dialog-actions"><button className="button secondary" onClick={close} disabled={busy}>Cancel</button>
              <button className="button danger" disabled={busy} onClick={() => void deleteEntry(overlay.item)}>{busy ? 'Deleting…' : 'Delete entry'}</button></div>
          </div>
        </Dialog>}
      </div>
    </main>
  </div>
}

function Timeline({ items, onOpen }: { items: JournalEntry[]; onOpen: (item: JournalEntry) => void }) {
  let lastMonth = ''
  return <section aria-label="Journal entries" className="timeline">
    {items.map(item => {
      const month = item.entry.occurredOn.slice(0, 7)
      const startsMonth = lastMonth !== month
      lastMonth = month
      return <div key={item.entry.id}>
        {startsMonth && <h2 className="timeline-month">{formatDay(item.entry.occurredOn, { month: 'long', year: 'numeric' })}</h2>}
        <article className="timeline-row">
          <time dateTime={item.entry.occurredOn}><strong>{item.entry.occurredOn.slice(8)}</strong><span>{formatDay(item.entry.occurredOn, { weekday: 'short' })}</span></time>
          <div className="panel entry-card">
            <div className="entry-meta"><span className="badge">{item.category.label}</span>
              {item.entry.durationMinutes && <span className="duration"><Clock3 size={14} />{item.entry.durationMinutes} min</span>}</div>
            <h3><button className="entry-title" onClick={() => onOpen(item)}>{item.entry.title}<ArrowRight size={17} /></button></h3>
            {item.entry.contribution && <p className="entry-excerpt">{item.entry.contribution}</p>}
            {!!item.skills.length && <div className="tag-list">{item.skills.map(skill => <span key={skill.label}>{skill.label}</span>)}</div>}
          </div>
        </article>
      </div>
    })}
  </section>
}

function EntryDetail({ item, onClose, onEdit, onDelete }: { item: JournalEntry; onClose: () => void; onEdit: () => void; onDelete: () => void }) {
  const { entry, category, skills, evidence } = item
  return <Dialog title={entry.title} onClose={onClose}>
    <div className="dialog-form entry-detail">
      <div className="entry-meta"><span className="badge">{category.label}</span><time dateTime={entry.occurredOn}>{formatDay(entry.occurredOn, { dateStyle: 'long' })}</time>
        {entry.durationMinutes && <span className="duration"><Clock3 size={14} />{entry.durationMinutes} min</span>}</div>
      {entry.contribution && <section><h3>Contribution</h3><p>{entry.contribution}</p></section>}
      {entry.outcome && <section><h3>Outcome</h3><p>{entry.outcome}</p></section>}
      {entry.projectCompleted && <p className="badge">Completed project</p>}
      {entry.privateReflection && <section><h3>Private notes</h3><p>{entry.privateReflection}</p></section>}
      {!!skills.length && <section><h3>Skills</h3><div className="tag-list">{skills.map(skill => <span key={skill.label}>{skill.label} · {skill.stage}</span>)}</div></section>}
      {!!evidence.length && <section><h3>Evidence</h3><ul>{evidence.map(item => {
        let safeUrl = ''
        try { safeUrl = evidenceUrl(item.url ?? '') } catch { /* Treat invalid stored URLs as text. */ }
        return <li key={item.id}>{safeUrl ? <a href={safeUrl} target="_blank" rel="noopener noreferrer">{item.label} <ExternalLink size={14} /></a> : item.label}{item.note && <p>{item.note}</p>}</li>
      })}</ul></section>}
      <div className="dialog-actions detail-actions"><button className="button text-danger" onClick={onDelete}><Trash2 size={16} /> Delete</button><button className="button primary" onClick={onEdit}><Pencil size={16} /> Edit entry</button></div>
    </div>
  </Dialog>
}
