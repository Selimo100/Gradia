import { Copy, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useWorkspace } from '../app/workspace'
import { Delta, Empty, ErrorNotice, Grade, SubjectMark } from '../components/shared'
import { Button } from '../components/ui/button'
import { Dialog } from '../components/ui/dialog'
import { api } from '../lib/api'
import { gradeLabel, swissDate } from '../lib/format'
import type { Assessment, Assignment } from '../lib/types'
import { kinds, labels } from '../locales/de-CH'

export function Confirm({ title, description, actionLabel, operation, onClose }:
  { title: string; description: string; actionLabel: string; operation: () => Promise<void>; onClose: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  return <Dialog title={title} description={description} onClose={() => { if (!busy) onClose() }}>
    {error != null && <ErrorNotice error={error} />}
    <div className="dialog-actions">
      <Button variant="outline" onClick={onClose} disabled={busy}>{labels.cancel}</Button>
      <Button variant="danger" disabled={busy} onClick={async () => {
        setBusy(true)
        setError(null)
        try { await operation(); onClose() } catch (failure) { setError(failure) } finally { setBusy(false) }
      }}>{actionLabel}</Button>
    </div>
  </Dialog>
}

export function AssessmentTable({ items, actions = true, showSubject = true, showNotes = false }:
  { items: Assessment[]; actions?: boolean; showSubject?: boolean; showNotes?: boolean }) {
  const { data, profile, addGrade, refresh } = useWorkspace()
  const [remove, setRemove] = useState<Assessment>()
  const subjects = new Map(data.subjects.map(item => [item.id, item]))
  const assignments = new Map(data.assignments.map(item => [item.id, item]))
  if (!items.length) return <Empty title="Keine Prüfungen vorhanden" />
  return <>
    <div className="table-scroll"><table className="data-table mobile-table">
      <thead><tr><th>Prüfung</th>{showSubject && <th>Fach</th>}<th>Datum</th>
        <th>Eigene Note</th><th>Klassenschnitt</th><th>Gewicht</th><th>Differenz</th>{actions && <th className="table-actions">Aktionen</th>}</tr></thead>
      <tbody>{items.map(item => {
        const subject = subjects.get(assignments.get(item.assignmentId)?.subjectId ?? 0)
        const rounding = profile.preferences.rounding
        return <tr key={item.id}>
          <td data-label="Prüfung"><strong>{item.title}</strong><small>{kinds[item.kind]}{item.personalGrade == null && item.classAverage == null ? ' · Geplant' : ''}</small>
            {showNotes && item.notes && <small className="assessment-notes">{item.notes}</small>}</td>
          {showSubject && <td data-label="Fach">{subject && <Link className="subject-link" to={'/faecher/' + subject.id}><SubjectMark subject={subject} />{subject.name}</Link>}</td>}
          <td data-label="Datum" className="tabular">{swissDate(item.assessmentDate)}</td>
          <td data-label="Eigene Note"><Grade value={item.personalGrade} /></td>
          <td data-label="Klassenschnitt"><Grade value={item.classAverage} /></td>
          <td data-label="Gewicht" className="tabular">{item.weight}</td>
          <td data-label="Differenz"><Delta value={item.personalGrade != null && item.classAverage != null ? item.personalGrade - item.classAverage : null} rounding={rounding} /></td>
          {actions && <td data-label="Aktionen"><div className="row-actions">
            <Button size="icon" variant="ghost" title="Bearbeiten" aria-label={item.title + ' bearbeiten'} onClick={() => addGrade({ assessment: item })}><Pencil size={16} /></Button>
            {subject && !subject.archived && <Button size="icon" variant="ghost" title="Duplizieren" aria-label={item.title + ' duplizieren'} onClick={() => addGrade({ assessment: item, duplicate: true })}><Copy size={16} /></Button>}
            <Button size="icon" variant="ghost" title="Löschen" aria-label={item.title + ' löschen'} onClick={() => setRemove(item)}><Trash2 size={16} /></Button>
          </div></td>}
        </tr>
      })}</tbody>
    </table></div>
    {remove && <Confirm title="Prüfung löschen?" description={'«' + remove.title + '» und ihre Noten werden dauerhaft gelöscht.'}
      actionLabel="Prüfung löschen" onClose={() => setRemove(undefined)} operation={async () => {
        await api('/assessments/' + remove.id, 'DELETE')
        await refresh('Prüfung gelöscht.')
      }} />}
  </>
}

export function SubjectsTable({ items, rowAction, configuration = false }: {
  items: Assignment[]; rowAction?: (item: Assignment) => ReactNode; configuration?: boolean
}) {
  const { profile, data, addGrade } = useWorkspace()
  const subjects = new Map(data.subjects.map(subject => [subject.id, subject]))
  const categories = new Map(data.categories.map(category => [category.id, category.name]))
  const rounding = profile.preferences.rounding
  if (!items.length) return <Empty title="Noch keine Fächer zugewiesen" detail="Erstelle ein Fach oder weise dem Semester ein vorhandenes Fach zu." />
  return <div className="table-scroll"><table className="data-table mobile-table">
    <thead><tr><th>Fach</th><th>Kategorie</th>{data.education.bm && <th>BM</th>}<th>Noten</th><th>Eigener Schnitt</th>
      <th>Klassenschnitt</th><th>Vergleich Δ</th><th>{configuration ? 'Gewichtung' : 'Trend'}</th><th className="table-actions">Aktionen</th></tr></thead>
    <tbody>{items.map(item => {
      const subject = subjects.get(item.subjectId)
      if (!subject) return null
      const semester = data.semesters.find(s => s.id === item.semesterId)
      const previous = data.semesters.find(s => s.number === (semester?.number ?? 0) - 1)
      const previousStats = data.assignments.find(a => a.subjectId === item.subjectId && a.semesterId === previous?.id)?.stats
      const trend = item.stats.personal != null && previousStats?.personal != null ? item.stats.personal - previousStats.personal : null
      return <tr key={item.id}>
        <td data-label="Fach"><Link to={'/faecher/' + subject.id} className="subject-link"><SubjectMark subject={subject} />
          <strong>{subject.name}</strong>{subject.archived && <span className="badge">Archiviert</span>}</Link></td>
        <td data-label="Kategorie">{categories.get(subject.categoryId ?? 0) ?? '—'}</td>
        {data.education.bm && <td data-label="BM">{item.bm ? <span className="badge badge-violet">BM</span> : '—'}</td>}
        <td data-label="Noten">{gradeLabel(item.stats.personalCount)}</td>
        <td data-label="Eigener Schnitt"><Grade value={item.stats.personal} rounding={rounding} /></td>
        <td data-label="Klassenschnitt"><Grade value={item.stats.classAverage} rounding={rounding} /></td>
        <td data-label="Vergleich"><Delta value={item.stats.matched.difference} rounding={rounding} /></td>
        <td data-label={configuration ? 'Gewichtung' : 'Trend'}>{configuration
          ? <span className="tabular">{item.includeOverall ? item.overallWeight : '—'}{data.education.bm && item.bm && item.includeBm ? ' · BM ' + item.bmWeight : ''}</span>
          : <Delta value={trend} rounding={rounding} />}</td>
        <td data-label="Aktionen"><div className="row-actions">{rowAction?.(item)}
          {!subject.archived && <Button variant="ghost" size="icon" aria-label={'Note für ' + subject.name + ' hinzufügen'} title={labels.addGrade}
            onClick={() => addGrade({ assignmentId: item.id })}><Plus size={18} /></Button>}</div></td>
      </tr>
    })}</tbody>
  </table></div>
}
