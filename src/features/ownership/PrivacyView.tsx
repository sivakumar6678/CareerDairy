import { useEffect, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { displayError, type Settings } from '../../domain/journal'
import { Dialog } from '../../ui/Dialog'
import { backups } from './BackupView'

export function backupDue(settings?: Settings) {
  if (!settings?.backupReminderDays) return false
  return !settings.lastBackupAt || Date.now() - Date.parse(settings.lastBackupAt) >= settings.backupReminderDays * 86_400_000
}

export function PrivacyView({ settings }: { settings?: Settings }) {
  const [estimate, setEstimate] = useState<string>()
  const [notice, setNotice] = useState('')
  const [confirm, setConfirm] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    navigator.storage?.estimate?.().then(({ usage, quota }) => {
      if (active && usage !== undefined) setEstimate((usage / 1024 / 1024).toFixed(2) + ' MiB used' +
        (quota ? ' of an estimated ' + Math.round(quota / 1024 / 1024) + ' MiB quota' : ''))
    }).catch(() => undefined)
    return () => { active = false }
  }, [settings, deleting])
  async function persist() {
    try {
      const result = await navigator.storage.persist()
      setNotice(result ? 'This browser granted persistent storage.' : 'This browser did not grant persistent storage.')
    } catch { setNotice('Storage persistence could not be requested.') }
  }
  async function deleteData() {
    if (confirm !== 'DELETE MY DIARY' || busy) return
    setBusy(true); setError('')
    try {
      await backups.clearWorkspace()
      setDeleting(false); setConfirm('')
      setNotice('Diary records, profile, goals and local preferences were deleted.')
    } catch (failure) { setError(displayError(failure)) }
    finally { setBusy(false) }
  }
  return <>
    <header className="page-heading"><p className="eyebrow"><ShieldCheck size={16} /> Your device</p><h1>Data &amp; privacy</h1><p>Manage recovery, exports and the data in this browser profile.</p></header>
    {notice && <p role="status" className="notice">{notice}</p>}
    {!deleting && error && <p role="alert" className="error">{error}</p>}
    <div className="growth-columns ownership-columns">
      <section className="panel growth-panel ownership-fields"><h2>Local storage</h2>
        <p>Diary records remain in IndexedDB on this device. CareerDiary does not encrypt the live store. Someone with access to this browser profile or device may be able to read your records.</p>
        <p>Browser storage can be cleared or evicted. A different browser profile or website address has a separate workspace. CareerDiary cannot recover lost records without a usable backup.</p>
        <p>{estimate ? 'Current origin estimate: ' + estimate + '. Includes browser-cached app files.' : 'This browser has not provided a storage estimate.'}</p>
        {typeof navigator.storage?.persist === 'function' && <button className="button secondary" onClick={() => void persist()}>Request persistent storage</button>}
        <p className="muted">For offline use, wait for Ready offline after your first online visit. Use your browser’s install or Add to Home Screen menu when available.</p>
      </section>
      <section className="panel growth-panel ownership-fields"><h2>Recovery and exports</h2>
        <p>Encrypted backups protect the exported file using your password. Professional exports are readable and outside CareerDiary’s control after you copy or download them.</p>
        <div className="growth-actions"><a className="button secondary" href="#/backup">Backup &amp; restore</a><a className="button secondary" href="#/share">Professional sharing</a></div>
        <label>Backup reminder<select value={settings?.backupReminderDays ?? 0} onChange={async event => {
          const days = Number(event.target.value)
          setError('')
          try { await backups.reminders(days); setNotice(days ? 'In-app backup reminder saved.' : 'In-app backup reminder turned off.') }
          catch (error) { setError(displayError(error)) }
        }}><option value={0}>Off</option>{[7, 14, 30, 90].map(days => <option value={days} key={days}>Every {days} days</option>)}</select></label>
        <p className="muted">Reminders appear while using CareerDiary, based on the last requested backup download.</p>
      </section>
    </div>
    <section className="panel growth-panel ownership-fields"><h2>Delete local data</h2>
      <p>Delete all journal records, skills, goals, custom categories, profile and preferences in this browser. Downloaded backups and copies you already shared remain outside the app.</p>
      <button className="button danger" onClick={() => { setDeleting(true); setConfirm(''); setError('') }}>Delete all local data</button>
    </section>
    {deleting && <Dialog title="Permanently delete this diary?" busy={busy} onClose={() => setDeleting(false)}>
      <form className="dialog-form ownership-fields" onSubmit={event => { event.preventDefault(); void deleteData() }}>
        <p>This action cannot be undone without a usable backup.</p>
        <label>Type DELETE MY DIARY to confirm<input autoComplete="off" value={confirm} onChange={event => setConfirm(event.target.value)} disabled={busy} /></label>
        {error && <p role="alert" className="error">{error}</p>}
        <div className="dialog-actions"><button type="button" className="button secondary" disabled={busy} onClick={() => setDeleting(false)}>Cancel</button>
          <button type="submit" className="button danger" disabled={busy || confirm !== 'DELETE MY DIARY'}>{busy ? 'Deleting…' : 'Permanently delete diary'}</button></div>
      </form>
    </Dialog>}
  </>
}
