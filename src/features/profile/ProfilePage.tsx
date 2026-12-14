import { useState, type FormEvent } from 'react'
import { UserRound } from 'lucide-react'
import { displayError, type Profile, type ProfileInput } from '../../domain/journal'

const careerStages = ['Student', 'Recent graduate', 'Working professional', 'Career transition', 'Other']

export function ProfilePage({ profile, onSave }: { profile?: Profile; onSave: (profile: ProfileInput) => Promise<void> }) {
  const [form, setForm] = useState<ProfileInput>({
    displayName: profile?.displayName ?? '', headline: profile?.headline ?? '',
    careerStage: profile?.careerStage ?? '', bio: profile?.bio ?? '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const change = (key: keyof ProfileInput, value: string) => setForm(old => ({ ...old, [key]: value }))
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try { await onSave(form) } catch (failure) { setError(displayError(failure)) }
    finally { setBusy(false) }
  }
  return <>
    <div className="page-heading"><p className="eyebrow"><UserRound size={15} /> About you</p><h1>Professional profile</h1><p>Keep a short introduction for your own reference. Every field is optional.</p></div>
    <form className="panel profile-form" onSubmit={submit}>
      <fieldset disabled={busy}>
        <label>Display name<input value={form.displayName} maxLength={200} onChange={event => change('displayName', event.target.value)} /></label>
        <label>Professional headline<input value={form.headline} maxLength={200} placeholder="e.g. Frontend developer" onChange={event => change('headline', event.target.value)} /></label>
        <label>Career stage<select value={form.careerStage} onChange={event => change('careerStage', event.target.value)}>
          <option value="">Select a stage</option>{careerStages.map(stage => <option key={stage}>{stage}</option>)}
        </select></label>
        <label>Short bio<textarea rows={4} value={form.bio} maxLength={20000} onChange={event => change('bio', event.target.value)} /></label>
      </fieldset>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
    </form>
  </>
}
