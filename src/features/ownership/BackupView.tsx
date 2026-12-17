import { useMemo, useState, type FormEvent } from 'react'
import { Archive } from 'lucide-react'
import { repository } from '../../data/journal-db'
import { BackupRepository } from '../../data/backup-repository'
import { maxFileBytes, maxPlainBytes, selectBackup, tables, validatePayload, type BackupPayload, type BackupScope, type WorkspaceData } from '../../domain/backup-model'
import { actionCounts, planRestore, type Choices, type Choice } from '../../domain/restore'
import { displayError, JournalError, validDay } from '../../domain/journal'
import { decryptBackup, encryptBackup, inspectEnvelope, passwordStrength } from '../../platform/backup-crypto'
import { downloadText } from '../../platform/local-export'
import type { Snapshot } from '../growth/types'

export const backups = new BackupRepository(repository.db)
const initialScope: BackupScope = { full: true, category: '', skill: '', project: '', from: '', to: '', entries: [] }

export function BackupView({ data }: { data: Snapshot }) {
  const [scope, setScope] = useState(initialScope)
  const [preview, setPreview] = useState<BackupPayload>()
  const [previewDetails, setPreviewDetails] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [file, setFile] = useState<ReturnType<typeof inspectEnvelope>>()
  const [incoming, setIncoming] = useState<BackupPayload>()
  const [local, setLocal] = useState<WorkspaceData>()
  const [choices, setChoices] = useState<Choices>({})
  const [approved, setApproved] = useState(false)
  const [previewLimit, setPreviewLimit] = useState(50)
  const [busy, setBusy] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showRestorePassword, setShowRestorePassword] = useState(false)
  const [report, setReport] = useState<ReturnType<typeof actionCounts>>()
  const plan = useMemo(() => incoming && local ? planRestore(local, incoming, choices) : undefined, [incoming, local, choices])
  const counts = plan && actionCounts(plan)
  const visibleLines = useMemo(() => plan ? [...plan.lines].sort((a, b) => Number(Boolean(b.conflict)) - Number(Boolean(a.conflict))).slice(0, previewLimit) : [], [plan, previewLimit])
  const change = <K extends keyof BackupScope>(key: K, value: BackupScope[K]) => {
    setScope(old => ({ ...old, [key]: value }))
    setPreview(undefined); setPreviewDetails(false); setPassword(''); setConfirm('')
  }
  async function perform(label: string, action: () => Promise<void>) {
    if (busy) return
    setBusy(label); setError(''); setNotice('')
    try { await action() } catch (failure) { setError(displayError(failure)) }
    finally { setBusy('') }
  }
  function prepare() {
    return perform('Reading local records…', async () => {
      if (!scope.full && ((scope.from && !validDay(scope.from)) || (scope.to && !validDay(scope.to)) || (scope.from && scope.to && scope.from > scope.to))) throw new JournalError('Choose a valid backup date range.')
      const selected = validatePayload(selectBackup(await backups.snapshot(), scope))
      if (!scope.full && !selected.entries.length) throw new JournalError('No journal entries match this selection.')
      if (new TextEncoder().encode(JSON.stringify(selected)).length > maxPlainBytes) throw new JournalError('This backup is too large. Select a smaller date range or fewer entries.')
      setPreview(selected); setPreviewDetails(false)
    })
  }
  function exportFile(event: FormEvent) {
    event.preventDefault()
    if (!preview) return
    void perform('Encrypting backup…', async () => {
      if (password !== confirm) throw new JournalError('Passwords do not match.')
      const output = await encryptBackup(preview, password)
      await backups.checkWorkspace(data.settings?.workspaceEpoch)
      downloadText(output, 'careerdiary-' + preview.exportedAt.slice(0, 10) + '.careerdiary', 'application/json')
      setPreview(undefined); setPreviewDetails(false)
      try {
        await backups.recordExport({ id: preview.backupId, createdAt: preview.exportedAt, scope: scope.full ? 'full' : 'selective',
          schemaVersion: preview.schemaVersion, entries: preview.entries.length }, data.settings?.workspaceEpoch)
        setNotice('Encrypted download requested. Keep the file and its password somewhere you can recover them.')
      } catch { setNotice('Encrypted download requested. Local backup history could not be updated.') }
    }).finally(() => { setPassword(''); setConfirm('') })
  }
  function selectFile(selected?: File) {
    setFile(undefined); setIncoming(undefined); setLocal(undefined); setChoices({}); setApproved(false); setReport(undefined); setPreviewLimit(50)
    if (!selected) return
    void perform('Checking backup file…', async () => {
      if (selected.size > maxFileBytes) throw new JournalError('The backup exceeds the 16 MiB file limit.')
      setFile(inspectEnvelope(await selected.text()))
    })
  }
  function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!file || busy) return
    const form = event.currentTarget
    const secret = String(new FormData(form).get('restore-password') ?? '')
    form.reset()
    void perform('Authenticating and validating backup…', async () => {
      const payload = await decryptBackup(file, secret)
      setLocal(await backups.snapshot()); setIncoming(payload); setFile(undefined)
    })
  }
  function apply() {
    if (!incoming || !plan || !approved || plan.error) return
    void perform('Restoring in one transaction…', async () => {
      const result = await backups.restore(incoming, choices, plan.source, data.settings?.workspaceEpoch)
      setReport(result); setIncoming(undefined); setLocal(undefined); setChoices({}); setApproved(false)
    })
  }

  return <>
    <header className="page-heading"><p className="eyebrow"><Archive size={16} /> Data ownership</p><h1>Backup &amp; restore</h1><p>Create a password-protected recovery file or safely merge one into this diary.</p></header>
    {busy && <p className="notice" role="status">{busy}</p>}
    {notice && <p className="notice" role="status">{notice}</p>}
    {error && <p className="error" role="alert">{error}</p>}
    <div className="growth-columns ownership-columns">
      <section className="panel growth-panel">
        <h2>Create a backup</h2>
        <p>Recovery files can contain private diary content. For a readable professional summary, use <a className="source-link" href="#/share">Share</a>.</p>
        <fieldset disabled={Boolean(busy)} className="ownership-fields">
          <label>Backup scope<select value={scope.full ? 'full' : 'selective'} onChange={event => change('full', event.target.value === 'full')}><option value="full">Full workspace</option><option value="selective">Selected journal records</option></select></label>
          {!scope.full && <>
            <p className="muted">Filters combine. Selected records include their categories, skills, evidence and links between selected entries. Your profile is included only in full backups.</p>
            <label>Backup category<select value={scope.category} onChange={event => change('category', event.target.value)}><option value="">All categories</option>{data.categories.map(row => <option value={row.id} key={row.id}>{row.label}</option>)}</select></label>
            <label>Backup skill<select value={scope.skill} onChange={event => change('skill', event.target.value)}><option value="">All skills</option>{data.tags.map(row => <option value={row.id} key={row.id}>{row.label}</option>)}</select></label>
            <label>Project and directly linked records<select value={scope.project} onChange={event => change('project', event.target.value)}><option value="">All projects</option>{data.journal.filter(row => row.category.id === 'projects').map(row => <option value={row.entry.id} key={row.entry.id}>{row.entry.title}</option>)}</select></label>
            <div className="field-grid"><label>Backup from<input type="date" value={scope.from} onChange={event => change('from', event.target.value)} /></label><label>Backup to<input type="date" value={scope.to} onChange={event => change('to', event.target.value)} /></label></div>
            <label>Limit to individual entries<select multiple value={scope.entries} onChange={event => change('entries', Array.from(event.target.selectedOptions, option => option.value))}>{data.journal.map(row => <option value={row.entry.id} key={row.entry.id}>{row.entry.title} · {row.entry.occurredOn}</option>)}</select></label>
            <label className="growth-check"><input type="checkbox" checked={Boolean(scope.includeGoals)} onChange={event => change('includeGoals', event.target.checked)} /> Include linked goals whose entries and skills are all selected</label>
          </>}
          <button className="button secondary" onClick={() => void prepare()}>Prepare backup preview</button>
        </fieldset>
        {preview && <form className="ownership-fields" onSubmit={exportFile}>
          <p>Snapshot created <time dateTime={preview.exportedAt}>{new Date(preview.exportedAt).toLocaleString()}</time> · Schema {preview.schemaVersion}</p>
          <ul className="insight-list">{tables.map(table => <li key={table}>{table}: {preview[table]?.length ?? 0}</li>)}</ul>
          <details onToggle={event => setPreviewDetails(event.currentTarget.open)}><summary>Inspect the exact backup content</summary>
            {previewDetails && <pre className="ownership-preview">{JSON.stringify(preview, null, 2)}</pre>}</details>
          <label>Backup password<input type={showPassword ? 'text' : 'password'} autoComplete="new-password" required value={password} onChange={event => setPassword(event.target.value)} /></label>
          <label>Confirm backup password<input type={showPassword ? 'text' : 'password'} autoComplete="new-password" required value={confirm} onChange={event => setConfirm(event.target.value)} /></label>
          <label className="growth-check"><input type="checkbox" checked={showPassword} onChange={event => setShowPassword(event.target.checked)} /> Show backup passwords</label>
          <p className="muted">Use a unique passphrase of at least 14 characters. Several unrelated words or a generated password are better choices. CareerDiary cannot recover a forgotten password.</p>
          {password && <p role="status">{{ unsupported: 'Use at least 14 characters and no more than 1,024 UTF-8 bytes.', weak: 'Avoid predictable words or repeated characters.', minimum: 'Meets the minimum length. A longer random passphrase is preferable.', long: 'Meets the recommended length. Use words or characters others cannot guess.' }[passwordStrength(password)]}</p>}
          <button className="button primary" disabled={Boolean(busy)}>Download encrypted backup</button>
        </form>}
      </section>
      <section className="panel growth-panel">
        <h2>Restore a backup</h2>
        <p>Preview changes before applying them. Existing records stay in place unless you choose to import a conflicting version.</p>
        <label>Backup file<input type="file" accept=".careerdiary,.json,application/json" disabled={Boolean(busy)} onChange={event => {
          const selected = event.target.files?.[0]; event.target.value = ''; selectFile(selected)
        }} /></label>
        {file && <form className="ownership-fields" onSubmit={unlock}>
          <label>Restore password<input type={showRestorePassword ? 'text' : 'password'} name="restore-password" autoComplete="off" required /></label>
          <label className="growth-check"><input type="checkbox" checked={showRestorePassword} onChange={event => setShowRestorePassword(event.target.checked)} /> Show restore password</label>
          <button className="button primary" disabled={Boolean(busy)}>Unlock backup</button>
        </form>}
        {incoming && plan && counts && <>
          <h3>Restore preview</h3>{plan && plan.consumedDrafts.length > 0 && <p>Restoring completed entries will replace {plan.consumedDrafts.length} matching unfinished drafts.</p>}<p>Created {new Date(incoming.exportedAt).toLocaleString()} · Compatible schema {incoming.schemaVersion}</p>
          <Report counts={counts} />
          {plan.error && <p role="alert" className="error">{plan.error}</p>}
          <details open={plan.lines.some(row => row.conflict) || undefined}><summary>Review individual records and conflicts</summary>
            <ul className="restore-list">{visibleLines.map(row => <li key={row.key}><span><strong>{row.label}</strong><small>{row.table} · {row.action}{row.detail ? ' · ' + row.detail : ''}</small></span>
              {row.conflict && <><label>Resolve {row.label}<select value={choices[row.key] ?? 'keep'} disabled={Boolean(busy)} onChange={event => {
                setChoices(old => ({ ...old, [row.key]: event.target.value as Choice })); setApproved(false)
              }}><option value="keep">Keep existing</option><option value="import">Use imported</option><option value="skip">Skip incoming record and dependencies</option></select></label>
              <details><summary>Compare local and imported fields</summary><pre className="ownership-preview">{JSON.stringify(row.changes, null, 2)}</pre></details></>}</li>)}</ul>
            {visibleLines.length < plan.lines.length && <button className="button secondary" onClick={() => setPreviewLimit(limit => limit + 50)}>Show more restore records</button>}
          </details>
          <div className="growth-actions"><button className="button secondary" disabled={Boolean(busy)} onClick={() => void perform('Refreshing preview…', async () => {
            setLocal(await backups.snapshot()); setApproved(false)
          })}>Refresh restore preview</button><button className="button secondary" disabled={Boolean(busy)} onClick={() => { setIncoming(undefined); setLocal(undefined); setApproved(false) }}>Cancel restore</button></div>
          <label className="growth-check"><input type="checkbox" checked={approved} onChange={event => setApproved(event.target.checked)} /> I reviewed these changes</label>
          <button className="button primary" disabled={!approved || Boolean(busy || plan.error)} onClick={apply}>Apply restore</button>
        </>}
        {report && <div className="notice" role="status"><strong>Restore complete</strong><Report counts={report} /></div>}
        <h3>Backup history</h3>
        <p className="muted">This device keeps metadata for the last 30 requested downloads. Open the saved file to restore.</p>
        {data.settings?.backupHistory?.length ? <ul className="insight-list">{data.settings.backupHistory.map(item => <li key={item.id}><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time> · {item.scope} · schema {item.schemaVersion} · {item.entries} entries</li>)}</ul> : <p>No backups recorded on this device.</p>}
      </section>
    </div>
  </>
}

function Report({ counts }: { counts: ReturnType<typeof actionCounts> }) {
  return <p>{counts.add} added · {counts.update} updated · {counts.duplicate} duplicates · {counts.keep} kept · {counts.skip} skipped · {counts.blocked} blocked</p>
}
