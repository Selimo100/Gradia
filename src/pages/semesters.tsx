import { CalendarDays, Copy, Pencil, Plus, Printer, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useWorkspace } from '../app/workspace'
import { DistributionChart } from '../components/charts'
import { ButtonLink, Check, Delta, Empty, ErrorNotice, Field, Grade, Input, Kpi, PageIntro, Panel, Select, SemesterLabel, StatusBadge } from '../components/shared'
import { Button } from '../components/ui/button'
import { Dialog } from '../components/ui/dialog'
import { SemesterEditor } from '../features/semester-editor'
import { AssessmentTable, Confirm, SubjectsTable } from '../features/tables'
import { api, ApiError } from '../lib/api'
import { decimal, grade, gradeLabel } from '../lib/format'
import type { Assignment, Semester } from '../lib/types'
import { labels } from '../locales/de-CH'

export default function Semesters() {
  const { semesterId } = useParams()
  const { data, profile } = useWorkspace()
  if (semesterId) {
    const semester = data.semesters.find(item => item.id === Number(semesterId))
    return semester ? <SemesterDetail key={semesterId} semester={semester} /> :
      <Empty title="Semester nicht gefunden" action={<ButtonLink to="/semester">Zu den Semestern</ButtonLink>} />
  }
  const rounding = profile.preferences.rounding
  return <div className="page-stack">
    <PageIntro title="Semester" description="Sieh alle Semester deiner Lehre und verwalte Zeiträume, Fächer und Ziele." />
    <div className="card-grid">{data.semesters.map(item => <article className="panel semester-card" key={item.id}>
      <div className="semester-card-top"><span className="metric-icon tone-violet"><CalendarDays size={19} /></span><StatusBadge semester={item} /></div>
      <h2><Link to={'/semester/' + item.id}>{item.number}. Semester</Link></h2>
      <p className="muted">{item.year}. Lehrjahr</p>
      <SemesterLabel semester={item} />
      <dl className="summary-list">
        <div><dt>Gesamtschnitt</dt><dd>{grade(item.stats.overallPersonal, rounding)}</dd></div>
        <div><dt>Klassenschnitt Gesamt</dt><dd>{grade(item.stats.overallClass, rounding)}</dd></div>
        {data.education.bm && <>
          <div><dt>BM-Schnitt</dt><dd>{grade(item.stats.bmPersonal, rounding)}</dd></div>
          <div><dt>Klassenschnitt BM</dt><dd>{grade(item.stats.bmClass, rounding)}</dd></div>
        </>}
      </dl>
      <span className="muted">{item.stats.subjectCount} Fächer · {item.stats.assessments} Prüfungen</span>
      <ButtonLink to={'/semester/' + item.id} secondary>Semester öffnen</ButtonLink>
    </article>)}</div>
  </div>
}

function SemesterDetail({ semester }: { semester: Semester }) {
  const { data, profile, editSubject, selected, refresh, addGrade } = useWorkspace()
  const [dates, setDates] = useState(false)
  const [editAssignment, setEditAssignment] = useState<Assignment>()
  const [removeAssignment, setRemoveAssignment] = useState<Assignment>()
  const [mode, setMode] = useState<'assign' | 'copy'>()
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const { stats } = semester
  const bm = data.education.bm
  const rounding = profile.preferences.rounding
  const assignments = data.assignments.filter(item => item.semesterId === semester.id)
  const assessments = data.assessments.filter(item => assignments.some(assignment => assignment.id === item.assignmentId))
  const previous = data.semesters.find(item => item.number === semester.number - 1)
  const subjects = data.subjects.filter(subject => !subject.archived && !assignments.some(item => item.subjectId === subject.id))
  const otherSemesters = data.semesters.filter(item => item.id !== semester.id && data.assignments.some(a => a.semesterId === item.id))
  const metrics = bm ? ['overallPersonal', 'bmPersonal', 'overallClass', 'bmClass'] as const : ['overallPersonal', 'overallClass'] as const
  const changed = (a: number | null, b?: number | null) => a != null && b != null ? a - b : null

  async function assign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = Number(new FormData(event.currentTarget).get('source'))
    setBusy(true)
    setError(null)
    try {
      await api('/semesters/' + semester.id + '/subjects' + (mode === 'copy' ? '/copy' : ''), 'POST',
        mode === 'copy' ? { sourceSemesterId: value } : { subjectId: value })
      await refresh(mode === 'copy' ? 'Fachzuweisungen kopiert.' : 'Fach zugewiesen.')
      setMode(undefined)
    } catch (failure) { setError(failure) } finally { setBusy(false) }
  }

  return <div className="page-stack semester-detail">
    <div className="no-print"><Link to="/semester" className="text-link">Alle Semester</Link></div>
    <PageIntro title={semester.number + '. Semester'} description={semester.year + '. Lehrjahr'}
      actions={<><Button variant="outline" onClick={() => setDates(true)}><Pencil size={16} /> Bearbeiten</Button>
        <Button variant="outline" onClick={() => window.print()}><Printer size={17} /> Bericht drucken</Button></>} />
    <div className="inline-actions"><StatusBadge semester={semester} /><SemesterLabel semester={semester} />
      <Button variant="ghost" size="sm" onClick={() => { selected(semester.id); addGrade({ semesterId: semester.id }) }}><Plus size={17} /> Note erfassen</Button></div>
    <p className="print-only">Gradia – Persönlicher Semesterbericht. Die Werte werden aus deinen Einträgen berechnet und sind keine offiziellen Schulresultate.</p>
    <div className="kpi-grid">{metrics.map(key => {
      const target = key === 'overallPersonal' ? semester.overallTarget : key === 'bmPersonal' ? semester.bmTarget : null
      return <Kpi key={key} label={labels[key]} value={stats[key]} note={target == null ? undefined : 'Ziel ' + grade(target, rounding)}
        rounding={rounding} change={changed(stats[key], previous?.stats[key])} />
    })}</div>
    <div className="dashboard-grid">
      <Panel title="Notenverteilung"><DistributionChart values={assessments.flatMap(item => item.personalGrade == null ? [] : [item.personalGrade])} /></Panel>
      <Panel title="Vergleich mit der Klasse" description="Grundlage sind Prüfungen mit eigener Note und Klassenschnitt.">
        <dl className="summary-list">
          <div><dt>Prüfungen mit Klassenschnitt</dt><dd>{stats.classCount} von {stats.assessments}</dd></div>
          <div><dt>Prüfungen mit beiden Werten</dt><dd>{stats.matchedCount} von {stats.assessments}</dd></div>
          <div><dt>Differenz Gesamt</dt><dd><Delta value={stats.overallMatched.difference} rounding={rounding} /></dd></div>
          {bm && <div><dt>Differenz BM</dt><dd><Delta value={stats.bmMatched.difference} rounding={rounding} /></dd></div>}
          {previous && <div><dt>Gesamtschnitt zum vorherigen Semester</dt><dd><Delta value={changed(stats.overallPersonal, previous.stats.overallPersonal)} rounding={rounding} /></dd></div>}
          {previous && <div><dt>Noten im vorherigen Semester</dt><dd>{gradeLabel(previous.stats.personalCount)}</dd></div>}
        </dl>
      </Panel>
    </div>
    <Panel title="Fachzuweisungen" description="Die Gewichtungen gelten für dieses Semester." action={<div className="inline-actions">
      {otherSemesters.length > 0 && <Button size="sm" variant="outline" onClick={() => { setError(null); setMode('copy') }}><Copy size={16} /> Übernehmen</Button>}
      {subjects.length > 0 && <Button size="sm" variant="outline" onClick={() => { setError(null); setMode('assign') }}>Vorhandenes Fach zuweisen</Button>}
      <Button size="sm" onClick={() => editSubject({ semesterId: semester.id })}><Plus size={16} /> Fach erstellen</Button>
    </div>}>
      <SubjectsTable items={assignments} configuration rowAction={item => <div className="row-actions">
        <Button variant="ghost" size="icon" aria-label="Zuweisung bearbeiten" title="Zuweisung bearbeiten" onClick={() => setEditAssignment(item)}><Pencil size={16} /></Button>
        <Button variant="ghost" size="icon" aria-label="Zuweisung entfernen" title="Zuweisung entfernen" onClick={() => setRemoveAssignment(item)}><Trash2 size={16} /></Button>
      </div>} />
    </Panel>
    <Panel title="Prüfungen und Noten"><AssessmentTable items={[...assessments].reverse()} showNotes /></Panel>
    <section className="print-only">
      <h2>Berechnungsgrundlage</h2>
      <p>Fachschnitte berücksichtigen die Prüfungsgewichte. Semesterschnitte berücksichtigen die ausgewiesenen Fachgewichte und Zuweisungen. Fehlende Noten und Klassenschnitte werden ausgelassen.</p>
      <table className="data-table"><thead><tr><th>Fach</th><th>Gesamt</th><th>BM</th><th>Prüfungen mit beiden Werten</th><th>Ziel</th></tr></thead>
        <tbody>{assignments.map(item => <tr key={item.id}><td>{data.subjects.find(subject => subject.id === item.subjectId)?.name}</td>
          <td>{item.includeOverall ? item.overallWeight : 'Ausgeschlossen'}</td><td>{item.bm && item.includeBm ? item.bmWeight : 'Ausgeschlossen'}</td>
          <td>{item.stats.matchedCount} von {item.stats.assessments}</td><td><Grade value={item.target} rounding={rounding} /></td></tr>)}</tbody></table>
    </section>
    {dates && <SemesterEditor semester={semester} onClose={() => setDates(false)} />}
    {editAssignment && <AssignmentEditor assignment={editAssignment} onClose={() => setEditAssignment(undefined)} />}
    {removeAssignment && <Confirm title="Fachzuweisung entfernen?" onClose={() => setRemoveAssignment(undefined)}
      description={removeAssignment.stats.assessments ? 'Alle Prüfungen dieser Fachzuweisung werden dauerhaft gelöscht. Archiviere das Fach, wenn du die Noten behalten möchtest.' :
        'Das Fach wird aus diesem Semester entfernt. Andere Semester bleiben verfügbar.'}
      actionLabel="Zuweisung entfernen" operation={async () => {
        await api('/semester-subjects/' + removeAssignment.id + '?confirmed=' + (removeAssignment.stats.assessments > 0), 'DELETE')
        await refresh('Fachzuweisung entfernt.')
      }} />}
    {mode && <Dialog title={mode === 'copy' ? 'Fächer aus einem Semester übernehmen' : 'Vorhandenes Fach zuweisen'}
      description={mode === 'copy' ? 'Übernimmt Fachzuweisungen und Gewichtungen. Vorhandene Zuweisungen und Prüfungen bleiben erhalten.' : undefined}
      onClose={() => { if (!busy) setMode(undefined) }}>
      <form className="form-stack" onSubmit={assign}>
        <Field label={mode === 'copy' ? 'Quellsemester' : 'Fach'}><Select name="source" required defaultValue={mode === 'copy' ? previous?.id ?? '' : ''}>
          <option value="">Bitte wählen</option>{mode === 'copy' ? otherSemesters.map(item => <option key={item.id} value={item.id}>{item.number}. Semester</option>) :
            subjects.map(subject => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
        </Select></Field>
        {error != null && <ErrorNotice error={error} />}
        <div className="dialog-actions"><Button variant="outline" onClick={() => setMode(undefined)} disabled={busy}>{labels.cancel}</Button>
          <Button type="submit" disabled={busy}>{mode === 'copy' ? 'Übernehmen' : 'Zuweisen'}</Button></div>
      </form>
    </Dialog>}
  </div>
}

function AssignmentEditor({ assignment, onClose }: { assignment: Assignment; onClose: () => void }) {
  const { data, refresh } = useWorkspace()
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  return <Dialog title="Fachzuweisung bearbeiten" onClose={() => { if (!busy) onClose() }}>
    <form className="form-stack" onSubmit={async event => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      const bmWeight = data.education.bm ? decimal(fields.get('bmWeight')) : assignment.bmWeight
      const overallWeight = decimal(fields.get('overallWeight'))
      const target = decimal(fields.get('target'))
      if (!((bmWeight ?? 0) > 0 && (overallWeight ?? 0) > 0 && (target == null || (target >= 1 && target <= 6)))) {
        setError(new ApiError(400, 'validation_failed'))
        return
      }
      setBusy(true)
      setError(null)
      try {
        await api('/semester-subjects/' + assignment.id, 'PUT', {
          bm: data.education.bm ? fields.has('bm') : assignment.bm,
          includeBm: data.education.bm ? fields.has('includeBm') : assignment.includeBm,
          includeOverall: fields.has('includeOverall'), bmWeight, overallWeight, target,
        })
        await refresh('Fachzuweisung aktualisiert.')
        onClose()
      } catch (failure) { setError(failure) } finally { setBusy(false) }
    }}>
      {data.education.bm && <>
        <Check name="bm" defaultChecked={assignment.bm}>BM-relevant</Check>
        <Check name="includeBm" defaultChecked={assignment.includeBm}>In den BM-Schnitt einrechnen</Check>
        <Field label="Gewichtung BM"><Input required inputMode="decimal" name="bmWeight" defaultValue={assignment.bmWeight} /></Field>
      </>}
      <Check name="includeOverall" defaultChecked={assignment.includeOverall}>In den Gesamtschnitt einrechnen</Check>
      <Field label="Gewichtung Gesamt"><Input required inputMode="decimal" name="overallWeight" defaultValue={assignment.overallWeight} /></Field>
      <Field label="Zielnote"><Input inputMode="decimal" name="target" defaultValue={assignment.target ?? ''} placeholder="Optional" /></Field>
      {error != null && <ErrorNotice error={error} />}
      <div className="dialog-actions"><Button variant="outline" onClick={onClose} disabled={busy}>{labels.cancel}</Button><Button type="submit" disabled={busy}>{labels.save}</Button></div>
    </form>
  </Dialog>
}
