import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useWorkspace, type GradeOptions } from '../app/workspace'
import { Check, DateInput, Empty, ErrorNotice, Field, Input, Select, Textarea } from '../components/shared'
import { Button } from '../components/ui/button'
import { Dialog } from '../components/ui/dialog'
import { api } from '../lib/api'
import { decimal, parseSwissDate, swissDate } from '../lib/format'
import { kinds, labels } from '../locales/de-CH'
import type { AssessmentInput, Kind } from '../lib/types'

const requiredGrade = z.string().refine(value => {
  const number = decimal(value)
  return number != null && number >= 1 && number <= 6
}, 'Gib eine Note von 1 bis 6 ein.')
export const gradeInput = z.union([z.literal(''), requiredGrade])
export const weightInput = z.string().refine(value => (decimal(value) ?? 0) > 0, 'Gib eine positive Gewichtung ein.')
const schema = z.object({
  assignmentId: z.string().min(1, 'Wähle ein Fach.'),
  title: z.string().trim().min(1, 'Gib einen Titel ein.').max(150, 'Der Titel darf höchstens 150 Zeichen enthalten.'),
  personalGrade: gradeInput,
  classAverage: gradeInput,
  weight: weightInput,
  kind: z.enum(['WRITTEN', 'ORAL', 'PRESENTATION', 'PROJECT', 'PRACTICAL', 'HOMEWORK', 'OTHER']),
  assessmentDate: z.string().refine(value => parseSwissDate(value) != null, 'Gib ein gültiges Datum im Format TT.MM.JJJJ ein.'),
  notes: z.string().max(2000, 'Notizen dürfen höchstens 2000 Zeichen enthalten.'),
})

type Values = z.infer<typeof schema>

export function GradeEditor({ options, onClose }: { options: GradeOptions; onClose: () => void }) {
  const { profile, data, semester, refresh, editSubject } = useWorkspace()
  const assessment = options.assessment
  const editing = assessment && !options.duplicate
  const currentAssignment = data.assignments.find(item => item.id === (assessment?.assignmentId ?? options.assignmentId))
  const [semesterId, setSemesterId] = useState(currentAssignment?.semesterId ?? options.semesterId ?? semester?.id ?? data.defaultSemesterId)
  const [addAnother, setAddAnother] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const subjects = new Map(data.subjects.map(subject => [subject.id, subject]))
  const available = data.assignments.filter(item => item.semesterId === semesterId
    && (!subjects.get(item.subjectId)?.archived || (editing && assessment.assignmentId === item.id)))
  const { register, handleSubmit, reset, setValue, formState: { errors, isSubmitting, isDirty } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      assignmentId: String(currentAssignment?.id ?? (available.length === 1 ? available[0].id : '')),
      title: assessment?.title ?? '',
      personalGrade: String(assessment?.personalGrade ?? options.personalGrade ?? ''),
      classAverage: String(assessment?.classAverage ?? ''),
      weight: String(assessment?.weight ?? options.weight ?? profile.preferences.defaultWeight),
      kind: assessment?.kind ?? 'WRITTEN',
      assessmentDate: swissDate(assessment?.assessmentDate ?? data.today),
      notes: assessment?.notes ?? '',
    },
  })

  function close() { if (!isSubmitting && (!isDirty || window.confirm('Ungespeicherte Änderungen verwerfen?'))) onClose() }

  return <Dialog title={editing ? 'Prüfung bearbeiten' : options.duplicate ? 'Prüfung duplizieren' : labels.addGrade}
    description="Erfasse eine Prüfung mit eigener Note, Klassenschnitt oder als geplanten Eintrag." onClose={close} wide>
    <form className="form-stack" noValidate onSubmit={handleSubmit(async values => {
      setError(null)
      const payload: AssessmentInput = {
        ...values,
        assignmentId: Number(values.assignmentId),
        assessmentDate: parseSwissDate(values.assessmentDate)!,
        personalGrade: decimal(values.personalGrade),
        classAverage: decimal(values.classAverage),
        weight: decimal(values.weight)!,
      }
      try {
        await api(editing ? '/assessments/' + assessment.id : '/assessments', editing ? 'PUT' : 'POST', payload)
        await refresh(editing ? 'Prüfung aktualisiert.' : 'Prüfung gespeichert.')
        if (!editing && addAnother) {
          reset({ ...values, title: '', personalGrade: '', classAverage: '', notes: '', weight: String(profile.preferences.defaultWeight) })
          document.getElementById('assessment-title')?.focus()
        } else onClose()
      } catch (failure) { setError(failure) }
    })}>
      <div className="form-grid">
        <Field label="Semester"><Select value={semesterId ?? ''} onChange={event => {
          const id = Number(event.target.value)
          setSemesterId(id)
          const assignments = data.assignments.filter(item => item.semesterId === id && !subjects.get(item.subjectId)?.archived)
          setValue('assignmentId', assignments.length === 1 ? String(assignments[0].id) : '', { shouldDirty: true })
        }}>
          {data.semesters.map(item => <option key={item.id} value={item.id}>{item.number}. Semester</option>)}
        </Select></Field>
        <Field label="Fach" error={errors.assignmentId?.message}><Select {...register('assignmentId')}>
          <option value="">Fach wählen</option>
          {available.map(item => <option key={item.id} value={item.id}>{subjects.get(item.subjectId)?.name}</option>)}
        </Select></Field>
      </div>
      {available.length === 0 ? <Empty title="Dieses Semester hat keine verfügbaren Fächer" action={
        <Button variant="outline" onClick={() => { onClose(); editSubject({ semesterId: semesterId ?? undefined }) }}><Plus size={16} /> Fach erstellen</Button>
      } /> : <>
        <Field label="Prüfungstitel" error={errors.title?.message}><Input id="assessment-title" placeholder="z. B. Algebra" {...register('title')} /></Field>
        <div className="form-grid">
          <Field label="Prüfungsdatum" error={errors.assessmentDate?.message}><DateInput {...register('assessmentDate')} /></Field>
          <Field label="Prüfungsart"><Select {...register('kind')}>
            {(Object.keys(kinds) as Kind[]).map(kind => <option key={kind} value={kind}>{kinds[kind]}</option>)}
          </Select></Field>
        </div>
        <div className="form-grid form-grid-three">
          <Field label="Eigene Note" error={errors.personalGrade?.message}><Input inputMode="decimal" placeholder="z. B. 5.25" {...register('personalGrade')} /></Field>
          <Field label="Klassenschnitt" error={errors.classAverage?.message}><Input inputMode="decimal" placeholder="Optional" {...register('classAverage')} /></Field>
          <Field label="Gewichtung" error={errors.weight?.message}><Input inputMode="decimal" {...register('weight')} /></Field>
        </div>
        <Field label="Notizen"><Textarea placeholder="Optional" {...register('notes')} /></Field>
        {!editing && <Check checked={addAnother} onChange={event => setAddAnother(event.target.checked)}>Anschliessend weitere Note erfassen</Check>}
      </>}
      {error != null && <ErrorNotice error={error} />}
      <div className="dialog-actions"><Button variant="outline" onClick={close}>{labels.cancel}</Button>
        <Button type="submit" disabled={isSubmitting || available.length === 0}>{labels.save}</Button></div>
    </form>
  </Dialog>
}
