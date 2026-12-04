import { BookOpen, CalendarDays, Check as CheckIcon, Plus, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useWorkspace } from '../app/workspace'
import { Brand, Check, ErrorNotice, Field, Input, Select, SemesterLabel, StatusBadge, SubjectMark } from '../components/shared'
import { Button } from '../components/ui/button'
import { api } from '../lib/api'
import type { Education, Profile, Semester } from '../lib/types'
import { SemesterEditor } from '../features/semester-editor'

const steps = ['Persönliche Angaben', 'Ausbildung', 'Semester', 'Erste Fächer', 'Zusammenfassung']
const templates = ['Mathematik', 'Deutsch', 'Englisch', 'Informatik']

export function Onboarding() {
  const { profile, data, refresh, editSubject, updateProfile, endSession } = useWorkspace()
  const education = data.education
  const step = education.onboardingStep
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const [dates, setDates] = useState<Semester>()
  const [bm, setBm] = useState(education.bm)
  const [duration, setDuration] = useState([2, 3, 4].includes(education.years) ? String(education.years) : 'custom')

  async function perform(operation: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await operation()
      await refresh()
    } catch (failure) { setError(failure) } finally { setBusy(false) }
  }

  function goTo(next: number, update: Partial<Education> = {}) {
    return api('/education', 'PUT', { ...education, ...update, onboardingStep: next })
  }

  function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    if (step === 1) {
      void perform(async () => {
        const updated = await api<Profile>('/users/me', 'PUT', {
          firstName: fields.get('firstName'), lastName: fields.get('lastName'), email: profile.email,
        })
        updateProfile(updated)
        await goTo(2, { school: String(fields.get('school')), profession: String(fields.get('profession')) })
      })
    } else if (step === 2) {
      void perform(() => goTo(3, {
        startYear: Number(fields.get('startYear')), years: Number(duration === 'custom' ? fields.get('customYears') : duration),
        bm, bmDescription: bm ? String(fields.get('bmDescription') ?? '') : '',
      }))
    } else if (step === 5) {
      void perform(() => api('/education/onboarding/complete', 'POST'))
    } else {
      void perform(() => goTo(step + 1))
    }
  }

  return <main className="setup-layout">
    <header className="setup-top"><Brand /><Button variant="ghost" onClick={() => void api('/auth/logout', 'POST').then(endSession).catch(setError)}>Abmelden</Button></header>
    <div className="setup-content">
      <ol className="steps" aria-label="Einrichtungsschritte">{steps.map((title, index) => <li key={title}
        aria-current={step === index + 1 ? 'step' : undefined} className={step >= index + 1 ? 'step-reached' : ''}>
        <span>{step > index + 1 ? <CheckIcon size={16} /> : index + 1}</span>{title}</li>)}</ol>
      <section className="panel setup-panel">
        <div className="metric-icon tone-violet">{step === 1 ? <UserRound size={22} /> : step === 4 ? <BookOpen size={22} /> : <CalendarDays size={22} />}</div>
        <h1>{steps[step - 1]}</h1>
        <p className="muted">{[
          'Bestätige deinen Namen. Die Angaben zu Schule und Lehrberuf sind freiwillig.',
          'Wähle das Startjahr und die Dauer deiner Lehre. Frühere Semester kannst du nachtragen.',
          'Pro Lehrjahr gibt es zwei Semester. Du kannst die Daten bei Bedarf anpassen.',
          'Lege deine ersten Fächer an oder ergänze sie später in der Übersicht.',
          'Prüfe deine Angaben, bevor du zu deiner Übersicht wechselst.',
        ][step - 1]}</p>
        <form className="form-stack" onSubmit={next}>
          {step === 1 && <div className="form-grid">
            <Field label="Vorname"><Input name="firstName" required maxLength={80} defaultValue={profile.firstName} /></Field>
            <Field label="Nachname"><Input name="lastName" required maxLength={80} defaultValue={profile.lastName} /></Field>
            <Field label="Schule"><Input name="school" maxLength={120} defaultValue={education.school} placeholder="Optional" /></Field>
            <Field label="Lehrberuf"><Input name="profession" maxLength={120} defaultValue={education.profession} placeholder="Optional" /></Field>
          </div>}
          {step === 2 && <>
            <div className="form-grid">
              <Field label="Startjahr"><Input name="startYear" type="number" min={1900} max={2200} required defaultValue={education.startYear} /></Field>
              <Field label="Dauer der Lehre"><Select value={duration} onChange={event => setDuration(event.target.value)}>
                {[2, 3, 4].map(year => <option key={year} value={year}>{year} Jahre</option>)}<option value="custom">Andere Dauer</option>
              </Select></Field>
            </div>
            {duration === 'custom' && <Field label="Anzahl Lehrjahre"><Input type="number" name="customYears" min={1} max={10} required defaultValue={education.years} /></Field>}
            <Check checked={bm} onChange={event => setBm(event.target.checked)}>Ich besuche die Berufsmaturität (BM)</Check>
            {bm && <Field label="BM-Richtung"><Input name="bmDescription" maxLength={120} defaultValue={education.bmDescription} placeholder="Optional" /></Field>}
          </>}
          {step === 3 && <div className="setup-list">{data.semesters.map(item => <div key={item.id}>
            <strong>{item.number}. Semester</strong><SemesterLabel semester={item} /><StatusBadge semester={item} />
            <Button variant="ghost" size="sm" onClick={() => setDates(item)}>Bearbeiten</Button>
          </div>)}</div>}
          {step === 4 && <>
            {data.subjects.length > 0 && <div className="setup-list">{data.subjects.map(subject => <div key={subject.id}>
              <SubjectMark subject={subject} /><strong>{subject.name}</strong>
            </div>)}</div>}
            <div className="inline-actions"><Button variant="outline" onClick={() => editSubject()}><Plus size={17} /> Fach erstellen</Button></div>
            <div className="form-stack"><span className="muted">Beispiele</span><div className="inline-actions">
              {templates.filter(name => !data.subjects.some(subject => subject.name === name)).map(template =>
                <Button key={template} variant="outline" size="sm" onClick={() => editSubject({ template })}>{template}</Button>)}
            </div></div>
          </>}
          {step === 5 && <dl className="summary-list">
            <div><dt>Für</dt><dd>{profile.firstName} {profile.lastName}</dd></div>
            <div><dt>Ausbildung</dt><dd>{education.profession || 'Lehre'}{education.school ? ' · ' + education.school : ''}</dd></div>
            <div><dt>Lehrbeginn und Dauer</dt><dd>{education.startYear} · {education.years} Jahre</dd></div>
            <div><dt>Berufsmaturität</dt><dd>{education.bm ? education.bmDescription || 'Ja' : 'Nein'}</dd></div>
            <div><dt>Erfasste Semester</dt><dd>{data.semesters.length}</dd></div>
            <div><dt>Erfasste Fächer</dt><dd>{data.subjects.length}</dd></div>
          </dl>}
          {error != null && <ErrorNotice error={error} />}
          <div className="setup-actions">
            {step > 1 && <Button variant="outline" onClick={() => void perform(() => goTo(step - 1))} disabled={busy}>Zurück</Button>}
            <Button type="submit" disabled={busy}>{step === 5 ? 'Zur Übersicht' : step === 4 && data.subjects.length === 0 ? 'Überspringen' : 'Weiter'}</Button>
          </div>
        </form>
      </section>
    </div>
    {dates && <SemesterEditor semester={dates} onClose={() => setDates(undefined)} />}
  </main>
}
