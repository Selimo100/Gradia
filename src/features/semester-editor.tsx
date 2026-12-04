import { useState, type FormEvent } from 'react'
import { useWorkspace } from '../app/workspace'
import { DateInput, ErrorNotice, Field, Input } from '../components/shared'
import { Button } from '../components/ui/button'
import { Dialog } from '../components/ui/dialog'
import { api, ApiError } from '../lib/api'
import { decimal, parseSwissDate, swissDate } from '../lib/format'
import type { Semester } from '../lib/types'
import { labels } from '../locales/de-CH'

export function SemesterEditor({ semester, onClose }: { semester: Semester; onClose: () => void }) {
  const { refresh, data } = useWorkspace()
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const startDate = parseSwissDate(String(form.get('startDate') ?? ''))
    const endDate = parseSwissDate(String(form.get('endDate') ?? ''))
    if (!startDate || !endDate || startDate > endDate) {
      setError(new ApiError(400, 'invalid_dates'))
      return
    }
    const bm = data.education.bm ? decimal(form.get('bmTarget')) : semester.bmTarget
    const overall = decimal(form.get('overallTarget'))
    if ([bm, overall].some(value => value != null && !(value >= 1 && value <= 6))) {
      setError(new ApiError(400, 'validation_failed'))
      return
    }
    setBusy(true)
    setError(null)
    try {
      await api('/semesters/' + semester.id, 'PUT', {
        startDate, endDate, bmTarget: bm, overallTarget: overall,
      })
      await refresh('Semester aktualisiert.')
      onClose()
    } catch (failure) { setError(failure) } finally { setBusy(false) }
  }

  return <Dialog title={semester.number + '. Semester bearbeiten'} description="Passe den Zeitraum und deine persönlichen Zielnoten an."
    onClose={() => { if (!busy) onClose() }}>
    <form className="form-stack" onSubmit={submit}>
      <div className="form-grid">
        <Field label="Semesterbeginn"><DateInput required name="startDate" defaultValue={swissDate(semester.startDate)} /></Field>
        <Field label="Semesterende"><DateInput required name="endDate" defaultValue={swissDate(semester.endDate)} /></Field>
      </div>
      <div className="form-grid">
        <Field label="Ziel für den Gesamtschnitt"><Input inputMode="decimal" name="overallTarget" defaultValue={semester.overallTarget ?? ''} placeholder="Optional" /></Field>
        {data.education.bm && <Field label="Ziel für den BM-Schnitt"><Input inputMode="decimal" name="bmTarget" defaultValue={semester.bmTarget ?? ''} placeholder="Optional" /></Field>}
      </div>
      {error != null && <ErrorNotice error={error} />}
      <div className="dialog-actions"><Button variant="outline" onClick={onClose} disabled={busy}>{labels.cancel}</Button>
        <Button type="submit" disabled={busy}>{labels.save}</Button></div>
    </form>
  </Dialog>
}
