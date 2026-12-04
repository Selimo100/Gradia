import { Download, ShieldAlert } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useWorkspace } from '../app/workspace'
import { ButtonLink, Check, ErrorNotice, Field, Input, PageIntro, Panel, Select } from '../components/shared'
import { Button } from '../components/ui/button'
import { Dialog } from '../components/ui/dialog'
import { api, ApiError, download } from '../lib/api'
import { decimal } from '../lib/format'
import type { Profile } from '../lib/types'
import { labels } from '../locales/de-CH'

function SettingsForm({ children, operation, resetOnSave = false }: { children: ReactNode; operation: (data: FormData) => Promise<void>; resetOnSave?: boolean }) {
  const [busy, setBusy] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState<unknown>(null)
  useEffect(() => {
    if (!dirty) return
    function beforeUnload(event: BeforeUnloadEvent) { event.preventDefault() }
    window.addEventListener('beforeunload', beforeUnload)
    return () => window.removeEventListener('beforeunload', beforeUnload)
  }, [dirty])
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    setBusy(true)
    setError(null)
    try { await operation(fields); if (resetOnSave) form.reset(); setDirty(false) } catch (failure) { setError(failure) } finally { setBusy(false) }
  }
  return <form className="form-stack" onChange={() => setDirty(true)} onSubmit={save}>
    <fieldset className="form-stack" disabled={busy}>{children}</fieldset>
    {error != null && <ErrorNotice error={error} />}
    <div className="inline-actions"><Button type="submit" disabled={busy || !dirty}>{labels.save}</Button></div>
  </form>
}

export default function SettingsPage({ accountOnly = false }: { accountOnly?: boolean }) {
  const { profile, data, updateProfile, refresh, endSession } = useWorkspace()
  const [deleting, setDeleting] = useState(false)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [downloadError, setDownloadError] = useState<unknown>(null)
  const [deleteError, setDeleteError] = useState<unknown>(null)
  const { preferences } = profile
  const { education } = data

  async function runDownload(path: string, filename: string) {
    setDownloadError(null)
    try { await download(path, filename) } catch (failure) { setDownloadError(failure) }
  }

  return <div className="page-stack settings-page">
    <PageIntro title={accountOnly ? 'Profil' : 'Einstellungen'} description={accountOnly ? 'Verwalte deine persönlichen Angaben und dein Konto.' :
      'Passe Gradia an deine Ausbildung und deine Darstellungswünsche an.'} />
    <div className="dashboard-grid">
      <Panel title="Persönliche Angaben">
        <SettingsForm operation={async fields => {
          const updated = await api<Profile>('/users/me', 'PUT', Object.fromEntries(fields))
          updateProfile(updated)
          await refresh('Profil gespeichert.')
        }}>
          <div className="form-grid">
            <Field label="Vorname"><Input name="firstName" autoComplete="given-name" required defaultValue={profile.firstName} maxLength={80} /></Field>
            <Field label="Nachname"><Input name="lastName" autoComplete="family-name" required defaultValue={profile.lastName} maxLength={80} /></Field>
          </div>
          <Field label="E-Mail-Adresse"><Input type="email" name="email" autoComplete="email" required defaultValue={profile.email} maxLength={254} /></Field>
          <Field label="Aktuelles Passwort" help="Für Änderungen an der E-Mail-Adresse.">
            <Input name="currentPassword" type="password" autoComplete="current-password" maxLength={72} /></Field>
        </SettingsForm>
      </Panel>
      <Panel title="Passwort ändern">
        <SettingsForm resetOnSave operation={async fields => {
          const updated = await api<Profile>('/users/me/password', 'PUT', Object.fromEntries(fields))
          updateProfile(updated)
          await refresh('Passwort geändert.')
        }}>
          <div className="form-stack">
            <Field label="Aktuelles Passwort"><Input name="currentPassword" type="password" autoComplete="current-password" required maxLength={72} /></Field>
            <Field label="Neues Passwort" help="Mindestens 12 Zeichen."><Input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={72} /></Field>
            <Field label="Neues Passwort bestätigen"><Input name="confirmation" type="password" autoComplete="new-password" required maxLength={72} /></Field>
          </div>
        </SettingsForm>
      </Panel>
      {!accountOnly && <>
        <Panel title="Ausbildung">
          <SettingsForm operation={async fields => {
            await api('/education', 'PUT', { startYear: Number(fields.get('startYear')), years: Number(fields.get('years')),
              school: fields.get('school'), profession: fields.get('profession'), bm: fields.has('bm'), bmDescription: fields.get('bmDescription'), onboardingStep: 5 })
            await refresh('Ausbildung aktualisiert.')
          }}>
            <Field label="Schule"><Input name="school" defaultValue={education.school} maxLength={120} /></Field>
            <Field label="Lehrberuf"><Input name="profession" defaultValue={education.profession} maxLength={120} /></Field>
            <div className="form-grid">
              <Field label="Startjahr"><Input name="startYear" type="number" min={1900} max={2200} required defaultValue={education.startYear} /></Field>
              <Field label="Lehrjahre"><Input name="years" type="number" min={1} max={10} required defaultValue={education.years} /></Field>
            </div>
            <Check name="bm" defaultChecked={education.bm}>Berufsmaturität (BM)</Check>
            <Field label="BM-Richtung"><Input name="bmDescription" defaultValue={education.bmDescription} maxLength={120} /></Field>
          </SettingsForm>
          <div className="settings-extra"><ButtonLink secondary to="/semester">Semesterdaten bearbeiten</ButtonLink></div>
        </Panel>
        <Panel title="Darstellung und Vorgaben">
          <SettingsForm operation={async fields => {
            const defaultWeight = decimal(fields.get('defaultWeight'))
            if (defaultWeight == null || !(defaultWeight > 0)) throw new ApiError(400, 'validation_failed')
            const updated = await api<Profile>('/users/me/preferences', 'PUT', {
              language: 'DE_CH', rounding: fields.get('rounding'), theme: fields.get('theme'), defaultWeight,
            })
            updateProfile(updated)
            await refresh('Einstellungen gespeichert.')
          }}>
            <Field label="Farbschema"><Select name="theme" defaultValue={preferences.theme}>
              <option value="SYSTEM">Systemeinstellung</option><option value="LIGHT">Hell</option><option value="DARK">Dunkel</option>
            </Select></Field>
            <Field label="Sprache"><Input value="Deutsch (Schweiz)" readOnly /></Field>
            <Field label="Durchschnitte anzeigen"><Select name="rounding" defaultValue={preferences.rounding}>
              <option value="TWO">Zwei Dezimalstellen</option><option value="ONE">Eine Dezimalstelle</option><option value="HALF">Auf halbe Noten gerundet</option>
            </Select></Field>
            <Field label="Standardgewicht für Prüfungen"><Input name="defaultWeight" required inputMode="decimal" defaultValue={preferences.defaultWeight} /></Field>
          </SettingsForm>
        </Panel>
      </>}
      <Panel title="Daten exportieren" description="Lade deine Noten als CSV oder dein Profil und alle Ausbildungsdaten als JSON herunter.">
        <div className="inline-actions">
          <Button variant="outline" onClick={() => void runDownload('/export/grades.csv', 'gradia-noten.csv')}><Download size={17} /> CSV herunterladen</Button>
          <Button variant="outline" onClick={() => void runDownload('/export', 'gradia.json')}><Download size={17} /> JSON herunterladen</Button>
          <ButtonLink secondary to="/semester">Zu den Semesterberichten</ButtonLink>
        </div>
        {downloadError != null && <ErrorNotice error={downloadError} />}
      </Panel>
      <Panel title="Konto löschen" description="Beim Löschen werden dein Konto sowie sämtliche Fächer, Noten und Einstellungen dauerhaft entfernt.">
        <Button variant="danger" onClick={() => { setDeleteError(null); setDeleting(true) }}><ShieldAlert size={17} /> Konto löschen</Button>
      </Panel>
    </div>
    {deleting && <Dialog title="Konto dauerhaft löschen?" description="Bestätige die Löschung mit deinem Passwort." onClose={() => { if (!deleteBusy) setDeleting(false) }}>
      <form className="form-stack" onSubmit={async event => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        setDeleteBusy(true)
        setDeleteError(null)
        try { await api('/users/me', 'DELETE', Object.fromEntries(fields)); endSession() }
        catch (failure) { setDeleteError(failure) } finally { setDeleteBusy(false) }
      }}>
        <Field label="Passwort"><Input type="password" name="password" autoComplete="current-password" required /></Field>
        {deleteError != null && <ErrorNotice error={deleteError} />}
        <div className="dialog-actions"><Button variant="outline" onClick={() => setDeleting(false)} disabled={deleteBusy}>{labels.cancel}</Button>
          <Button type="submit" variant="danger" disabled={deleteBusy}>Konto dauerhaft löschen</Button></div>
      </form>
    </Dialog>}
  </div>
}
