import { useState, type FormEvent } from 'react'
import { useWorkspace, type SubjectOptions } from '../app/workspace'
import { Check, ErrorNotice, Field, Input, Select, Textarea } from '../components/shared'
import { Button } from '../components/ui/button'
import { Dialog } from '../components/ui/dialog'
import { api, ApiError } from '../lib/api'
import { decimal } from '../lib/format'
import { labels, subjectIcons } from '../locales/de-CH'
import type { SubjectIcon } from '../lib/types'

export function SubjectEditor({ options, onClose }: { options: SubjectOptions; onClose: () => void }) {
  const { data, semester, refresh } = useWorkspace()
  const subject = options.subject
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const assigned = new Set(data.assignments.filter(item => item.subjectId === subject?.id).map(item => item.semesterId))
  const initialSemester = options.semesterId ?? semester?.id

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const bmWeight = decimal(fields.get('bmWeight'))
    const overallWeight = decimal(fields.get('overallWeight'))
    if (!((bmWeight ?? 0) > 0 && (overallWeight ?? 0) > 0)) {
      setError(new ApiError(400, 'validation_failed'))
      return
    }
    setBusy(true)
    setError(null)
    const categoryId = Number(fields.get('categoryId'))
    try {
      await api(subject ? '/subjects/' + subject.id : '/subjects', subject ? 'PUT' : 'POST', {
        name: fields.get('name'), shortName: fields.get('shortName'), description: fields.get('description'),
        color: fields.get('color'), icon: fields.get('icon'), categoryId: categoryId || null,
        bm: fields.has('bm'), bmWeight, overallWeight, archived: fields.has('archived'),
        semesterIds: fields.getAll('semesterIds').map(Number),
      })
      await refresh(subject ? 'Fach aktualisiert.' : 'Fach erstellt.')
      onClose()
    } catch (failure) { setError(failure) } finally { setBusy(false) }
  }

  return <Dialog title={subject ? 'Fach bearbeiten' : 'Fach erstellen'} onClose={() => { if (!busy) onClose() }} wide>
    <form className="form-stack" onSubmit={save}>
      <div className="form-grid">
        <Field label="Fachname"><Input required maxLength={100} name="name" defaultValue={subject?.name ?? options.template} placeholder="z. B. Mathematik" /></Field>
        <Field label="Kurzname"><Input maxLength={20} name="shortName" defaultValue={subject?.shortName} placeholder="Optional" /></Field>
      </div>
      <Field label="Beschreibung"><Textarea name="description" defaultValue={subject?.description} maxLength={2000} placeholder="Optional" /></Field>
      <div className="form-grid form-grid-three">
        <Field label="Kategorie"><Select name="categoryId" defaultValue={subject?.categoryId ?? ''}><option value="">Ohne Kategorie</option>
          {data.categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</Select></Field>
        <Field label="Symbol"><Select name="icon" defaultValue={subject?.icon ?? 'BOOK'}>
          {(Object.keys(subjectIcons) as SubjectIcon[]).map(icon => <option key={icon} value={icon}>{subjectIcons[icon]}</option>)}
        </Select></Field>
        <Field label="Farbe"><Input type="color" name="color" defaultValue={subject?.color ?? '#8053c5'} /></Field>
      </div>
      <Check name="bm" defaultChecked={subject?.bm}>BM-relevant</Check>
      <div className="form-grid">
        <Field label="Standardgewichtung BM"><Input name="bmWeight" required inputMode="decimal" defaultValue={subject?.bmWeight ?? 1} /></Field>
        <Field label="Standardgewichtung Gesamt"><Input name="overallWeight" required inputMode="decimal" defaultValue={subject?.overallWeight ?? 1} /></Field>
      </div>
      {data.semesters.length > 0 && <fieldset><legend>{subject ? 'Weiteren Semestern zuweisen' : 'Semestern zuweisen'}</legend>
        <div className="semester-checks">{data.semesters.map(item => <Check key={item.id} name="semesterIds" value={item.id}
          disabled={assigned.has(item.id)} defaultChecked={assigned.has(item.id) || (!subject && item.id === initialSemester)}>
          {item.number}. Semester
        </Check>)}</div></fieldset>}
      {subject && <Check name="archived" defaultChecked={subject.archived}>Fach archivieren und bisherige Noten behalten</Check>}
      {error != null && <ErrorNotice error={error} />}
      <div className="dialog-actions"><Button variant="outline" onClick={onClose} disabled={busy}>{labels.cancel}</Button>
        <Button type="submit" disabled={busy}>{labels.save}</Button></div>
    </form>
  </Dialog>
}
