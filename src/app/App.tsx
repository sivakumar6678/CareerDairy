import { CaptureLibrary } from '../features/journal/CaptureLibrary'
import { templateInput, type Draft } from '../domain/capture'
import { growth, blankRange, hours, observations, goalState } from '../domain/growth'
import { applyTheme, readTheme, themeKey, type Theme } from '../ui/theme'
import type { EntryInput } from '../domain/journal'
import { Fragment, useCallback, useEffect, useState } from 'react'
import { liveQuery } from 'dexie'
import {
  ArrowDownToLine, ArrowRight, BookOpen, CalendarDays, Clock3, ExternalLink,
  Feather, LockKeyhole, NotebookPen, Pencil, Plus, ShieldCheck, Trash2, UserRound, ChartNoAxesCombined, Flag, GitFork, Layers3, Search, Archive, Share2, Sparkles,
} from 'lucide-react'
import { repository, type JournalRepository } from '../data/journal-db'
import { displayError, evidenceUrl, formatDay, localDay, type JournalEntry } from '../domain/journal'
import { CalendarView, GrowthView, SearchView } from '../features/growth/RecordViews'
import { GoalsView, MapView, SkillsView } from '../features/growth/Workspaces'
import { BackupView } from '../features/ownership/BackupView'
import { PrivacyView, backupDue } from '../features/ownership/PrivacyView'
import { ShareView, WrappedView } from '../features/ownership/ShareView'
import { EntryEditor } from '../features/journal/EntryEditor'
import { ProfilePage } from '../features/profile/ProfilePage'
import { Dialog } from '../ui/Dialog'
import { usePwa } from '../platform/pwa'

type Snapshot = Awaited<ReturnType<JournalRepository['snapshot']>>
type Route = typeof links[number]['id']
type Overlay = { type: 'new'; id: string; quick?: boolean; resumed?: boolean; date?: string; seed?: EntryInput; prompts?: { contribution: string; outcome: string } } | { type: 'detail' | 'edit' | 'delete'; item: JournalEntry }

const links = [
  { id: 'home', label: 'Home', icon: NotebookPen },
  { id: 'library', label: 'Templates and drafts', icon: Layers3 },
  { id: 'journal', label: 'Journal', icon: BookOpen },
  { id: 'growth', label: 'Growth', icon: ChartNoAxesCombined },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'skills', label: 'Skills', icon: Layers3 },
  { id: 'map', label: 'Knowledge map', icon: GitFork },
  { id: 'goals', label: 'Goals', icon: Flag },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'wrapped', label: 'Wrapped', icon: Sparkles },
  { id: 'share', label: 'Share', icon: Share2 },
  { id: 'backup', label: 'Backup & restore', icon: Archive },
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'device', label: 'Data & privacy', icon: ShieldCheck },
] as const

function currentRoute(): Route {
  return links.find(link => window.location.hash === '#/' + link.id)?.id ?? 'journal'
}

const groups: { label: string; routes: Route[] }[] = [
  { label: 'Home', routes: ['home'] },
  { label: 'My Diary', routes: ['journal', 'library', 'search'] },
  { label: 'Planner', routes: [] },
  { label: 'Career', routes: ['calendar', 'skills', 'goals'] },
  { label: 'Intelligence', routes: ['growth', 'map', 'wrapped'] },
  { label: 'Career Passport', routes: ['share'] },
  { label: 'Settings and Data', routes: ['profile', 'device', 'backup'] },
]

export function App() {
  const [more, setMore] = useState(false)
  const [theme, setTheme] = useState(readTheme)

  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)')
    const refresh = () => applyTheme(theme)
    const onStorage = (event: StorageEvent) => {
      if (event.key === themeKey || event.key === null) setTheme(readTheme())
    }
    refresh()
    system.addEventListener('change', refresh)
    window.addEventListener('storage', onStorage)
    return () => {
      system.removeEventListener('change', refresh)
      window.removeEventListener('storage', onStorage)
    }
  }, [theme])

  const [route, setRoute] = useState(currentRoute)
  const [destination, setDestination] = useState<{ route: 'goals' | 'skills'; id: string }>()
  const [today, setToday] = useState(localDay)
  const [snapshot, setSnapshot] = useState<Snapshot>()
  const [storageError, setStorageError] = useState('')
  const [retry, setRetry] = useState(0)
  const [openOverlay, setOverlay] = useState<{ value: Overlay; epoch?: string }>()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const [shareDraft, setShareDraft] = useState<{ text: string; epoch?: string }>()
  const epoch = snapshot?.settings?.workspaceEpoch
  const overlay = openOverlay?.epoch === epoch ? openOverlay?.value : undefined
  const pwa = usePwa()
  const captureId = overlay?.type === 'new' ? overlay.id : undefined
  const saveDraft = useCallback(async (input: EntryInput) => {
    if (!captureId) return
    await repository.saveDraft(captureId, input, epoch)
  }, [captureId, epoch])
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (!snapshot || overlay || more || event.repeat || event.isComposing || event.defaultPrevented ||
        !event.altKey || event.getModifierState('AltGraph') || event.ctrlKey || event.metaKey || event.shiftKey || event.code !== 'KeyN' ||
        (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest('input, textarea, select, dialog, [role="textbox"]')))) return
      event.preventDefault()
      setOverlay({ value: { type: 'new', id: crypto.randomUUID(), quick: true }, epoch })
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [epoch, more, overlay, snapshot])

  useEffect(() => {
    setOverlay(current => current?.epoch === epoch ? current : undefined)
    setShareDraft(current => current?.epoch === epoch ? current : undefined)
    setDestination(undefined)
  }, [epoch])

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
  function show(next: Overlay) { setOverlay({ value: next, epoch }); setActionError(''); setNotice('') }
  function capture(date?: string, draft?: Draft, quick = false) {
    setMore(false)
    show({ type: 'new', id: draft?.id ?? crypto.randomUUID(), date, quick, resumed: Boolean(draft), seed: draft?.input })
  }
  function routeLink(id: Route) {
    const link = links.find(item => item.id === id)!
    const Icon = link.icon
    return <a key={id} href={'#/' + id} onClick={() => { setMore(false); setDestination(undefined); setShareDraft(undefined) }}
      aria-current={route === id ? 'page' : undefined}><Icon size={17} /><span>{link.label}</span></a>
  }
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

  return <div className="app-shell">
    <a href="#main-content" className="skip-link" onClick={event => {
      event.preventDefault()
      document.getElementById('main-content')?.focus()
    }}>Skip to content</a>
    <aside className="sidebar">
      <a className="brand" href="#/home" aria-label="CareerDiary home">
        <span className="brand-mark"><BookOpen size={21} /></span><span>Career<span className="brand-accent">Diary</span></span>
      </a>
      <nav aria-label="Main navigation" className="navigation">
        {groups.map(group => <section key={group.label} aria-label={group.label}>
          {group.label !== 'Home' && <span className="nav-group">{group.label}{!group.routes.length && <small>Planned</small>}</span>}
          {group.routes.map(routeLink)}
        </section>)}
      </nav>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {routeLink('home')}<a href="#/journal" aria-current={route === 'journal' ? 'page' : undefined}>Diary</a>
        <button className="button primary" type="button" onClick={() => capture(undefined, undefined, true)} disabled={!snapshot}>Capture</button>
        <span className="planner-unavailable">Planner <small>Planned</small></span>
        <button className="button secondary" type="button" onClick={() => setMore(true)}>More</button>
      </nav>
      {more && <Dialog title="More workspaces" onClose={() => setMore(false)}><nav className="workspace-menu" aria-label="More workspaces">
        {groups.slice(1).flatMap(group => group.routes.filter(id => id !== 'journal').map(routeLink))}
        <p>Planner is planned for a future enhancement.</p>
      </nav></Dialog>}
      <div className="sidebar-foot">
        <div className="privacy-stamp"><LockKeyhole size={15} /> Stored on this device</div>
        {snapshot?.profile?.displayName && <a className="profile-chip" href="#/profile"><UserRound size={16} /><span>{snapshot.profile.displayName}</span></a>}
      </div>
    </aside>
    <main id="main-content" tabIndex={-1} className="main">
      <div className="main-inner">
        <div className="utility">
          <label className="theme-control">Appearance<select value={theme} onChange={event => {
            const next = event.target.value as Theme
            try { localStorage.setItem(themeKey, next) } catch { setNotice('Appearance applies until reload.') }
            setTheme(next)
            applyTheme(next)
          }}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
          <button className="button primary desktop-capture" type="button" aria-keyshortcuts="Alt+N" title="Alt+N" disabled={!snapshot} onClick={() => capture(undefined, undefined, true)}><Plus size={16} /> Quick Capture</button>
          <span className="offline-label" role="status"><span className={pwa.ready ? 'status-dot ready' : 'status-dot'} />{pwa.ready ? 'Ready offline' : 'Offline setup pending'}</span>
          {pwa.canInstall && <button className="button secondary small" onClick={() => void pwa.install().catch(() => setNotice('Use your browser menu to install CareerDiary.'))}><ArrowDownToLine size={16} /> Install</button>}
          {pwa.updateAvailable && !overlay && route === 'journal' && <button className="button secondary small" onClick={() => void pwa.updateServiceWorker().catch(() => setNotice('The update could not be applied. Try again when connected.'))}>Apply update</button>}
        </div>
        {notice && <p className="notice" role="status">{notice}</p>}
        {route === 'journal' && backupDue(snapshot?.settings) && <p className="notice">Backup reminder: <a className="source-link" href="#/backup">Create a recovery file</a>.</p>}
        <Fragment key={epoch ?? 'initial'}>
        {storageError ? <div className="panel state-panel" role="alert"><h1>Journal unavailable</h1><p>{storageError}</p><button className="button primary" onClick={() => { setStorageError(''); setSnapshot(undefined); setRetry(value => value + 1) }}>Retry storage</button></div>
          : !snapshot ? <div className="panel state-panel" role="status" aria-busy="true">Opening your journal…</div>
          : route === 'home' ? <Home data={snapshot} today={today} open={openRecord} onCapture={() => capture(undefined, undefined, true)} />
          : route === 'library' ? <CaptureLibrary categories={snapshot.categories} epoch={epoch} onDraft={draft => capture(undefined, draft)}
              onTemplate={(template, custom) => show({ type: 'new', id: crypto.randomUUID(), seed: templateInput(template, custom), prompts: template })} />
          : route === 'growth' ? <GrowthView data={snapshot} today={today} open={openRecord} />
          : route === 'calendar' ? <CalendarView data={snapshot} today={today} open={openRecord} add={date => capture(date)} />
          : route === 'skills' ? <SkillsView data={snapshot} open={openRecord} initial={destination?.route === route ? destination.id : undefined} />
          : route === 'map' ? <MapView data={snapshot} open={openRecord} navigate={navigate} />
          : route === 'goals' ? <GoalsView data={snapshot} today={today} open={openRecord} initial={destination?.route === route ? destination.id : undefined} />
          : route === 'search' ? <SearchView data={snapshot} open={openRecord} navigate={navigate} />
          : route === 'backup' ? <BackupView data={snapshot} />
          : route === 'share' ? <ShareView data={snapshot} today={today} initial={shareDraft?.epoch === epoch ? shareDraft?.text : undefined} />
          : route === 'wrapped' ? <WrappedView data={snapshot} today={today} onShare={summary => {
            setShareDraft({ text: summary, epoch })
            window.location.hash = '#/share'
          }} />
          : route === 'profile' ? <ProfilePage profile={snapshot.profile} onSave={async profile => {
            await repository.saveProfile(profile)
            setNotice('Profile saved on this device.')
          }} />
          : route === 'device' ? <PrivacyView settings={snapshot.settings} onDeleted={() => {
            try { localStorage.removeItem('careerdiary-template-favorites'); localStorage.removeItem(themeKey) } catch { /* Storage may be unavailable. */ }
            setTheme('system'); applyTheme('system'); setNotice('Diary records, profile, goals and local preferences were deleted.')
          }} />
          : <>
            {!snapshot.welcomed && <section className="welcome panel" aria-labelledby="welcome-title">
              <div className="welcome-copy"><span className="welcome-icon"><Feather size={20} /></span><h2 id="welcome-title">Welcome to CareerDiary</h2><p>Start a private record of what you’re learning, building and working toward.</p>
                <div className="welcome-actions"><a className="button primary" href="#/profile">Create local profile <ArrowRight size={16} /></a><button type="button" className="button text-button" disabled={busy} onClick={() => void skipWelcome()}>Skip for now</button></div>
                {actionError && !overlay && <p role="alert" className="error">{actionError}</p>}
              </div>
            </section>}
            <div className="page-heading journal-heading">
              <div><p className="eyebrow"><CalendarDays size={15} /> Professional timeline</p><h1>Your journal</h1><p>Record the work, decisions and lessons you want to remember.</p></div>
              <button className="button primary" onClick={() => capture()}><Plus size={19} /> New entry</button>
            </div>
            {snapshot.journal.length ? <Timeline items={snapshot.journal} onOpen={item => show({ type: 'detail', item })} />
              : <section className="panel empty-state"><span className="empty-icon"><NotebookPen size={25} /></span><h2>Your journal is empty</h2><p>Start with a recent project, a skill you practiced, or a lesson worth keeping.</p></section>}
          </>}
        {snapshot && overlay && (overlay.type === 'new' || overlay.type === 'edit') && <EntryEditor
          key={overlay.type === 'new' ? overlay.id : overlay.item.entry.id}
          quick={overlay.type === 'new' && overlay.quick}
          resumed={overlay.type === 'new' && overlay.resumed}
          seed={overlay.type === 'new' ? overlay.seed : undefined}
          prompts={overlay.type === 'new' ? overlay.prompts : undefined}
          onDraft={overlay.type === 'new' ? saveDraft : undefined}
          date={overlay.type === 'new' ? overlay.date : undefined}
          item={overlay.type === 'edit' ? overlay.item : undefined} categories={snapshot.categories} onClose={close}
          onSave={async input => {
            await repository.saveEntry(input, overlay.type === 'edit' ? overlay.item.entry : undefined, overlay.type === 'new' ? { id: overlay.id, epoch } : undefined)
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
        </Fragment>
      </div>
    </main>
  </div>
}

function Home({ data, today, open, onCapture }: { data: Snapshot; today: string; open: (item: JournalEntry) => void; onCapture: () => void }) {
  const metrics = growth(data.journal, data.goals, blankRange, today)
  const goals = data.goals.filter(goal => goalState(goal, today) !== 'Completed')
  const insights = observations(data.journal, data.goals, data.tags, today)
  return <>
    <div className="page-heading home-hero"><div>
      <h1>{data.profile?.displayName ? 'Welcome, ' + data.profile.displayName : 'Welcome to CareerDiary'}</h1>
      <p>Review your progress and capture what you worked on.</p></div>
      <button className="button primary" onClick={onCapture}><Plus size={18} /> Quick Capture</button></div>
    <div className="library-grid home-metrics">
      {[['Activities', data.journal.length], ['Recorded learning', hours(metrics.time)], ['Skills explored', metrics.skills.size], ['Active goals', goals.length]].map(([label, value]) =>
        <section className="panel library-card" key={label}><h2>{label}</h2><strong>{value}</strong></section>)}
    </div>
    <div className="library-grid home-sections">
      <section className="panel library-card"><h2>Recent activities</h2>{!data.journal.length && <p>Your saved entries will appear here.</p>}
        {data.journal.slice(0, 5).map(item => <button className="button secondary" key={item.entry.id} onClick={() => open(item)}>{item.entry.title}</button>)}
        <a className="source-link" href="#/journal">Open journal</a><a className="source-link" href="#/library">Templates and drafts</a></section>
      <section className="panel library-card"><h2>Active goals</h2>{!goals.length && <p>No active goals.</p>}
        {goals.slice(0, 4).map(goal => <p key={goal.id}>{goal.title}</p>)}<a className="source-link" href="#/goals">Open goals</a></section>
      <section className="panel library-card"><h2>Insights</h2>{!insights.length && <p>Record activities to see patterns in your work.</p>}
        {insights.slice(0, 4).map(text => <p key={text}>{text}</p>)}<a className="source-link" href="#/growth">Open growth dashboard</a></section>
    </div>
  </>
}

function Timeline({ items, onOpen }: { items: JournalEntry[]; onOpen: (item: JournalEntry) => void }) {
  const [limit, setLimit] = useState(60)
  let lastMonth = ''
  return <section aria-label="Journal entries" className="timeline">
    {items.slice(0, limit).map(item => {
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
    {items.length > limit && <button className="button secondary" onClick={() => setLimit(value => value + 60)}>Show more journal entries</button>}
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
