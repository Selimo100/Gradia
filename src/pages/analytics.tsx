import { useState } from 'react'
import { useWorkspace } from '../app/workspace'
import { ComparisonChart, DistributionChart, seriesColors, TrendChart } from '../components/charts'
import { Check, Delta, Empty, Field, Grade, PageIntro, Panel, Select } from '../components/shared'
import { grade, gradeLabel } from '../lib/format'
import type { Semester } from '../lib/types'
import { semesterRow, semesterSeries } from './dashboard'

export default function Analytics() {
  const { data, semester, profile } = useWorkspace()
  const [period, setPeriod] = useState('all')
  const [scope, setScope] = useState('all')
  const [metric, setMetric] = useState('both')
  const [subjectIds, setSubjectIds] = useState<number[]>([])
  const [firstId, setFirstId] = useState(data.semesters[0]?.id)
  const [secondId, setSecondId] = useState(semester && semester.id !== data.semesters[0]?.id ? semester.id : data.semesters[1]?.id)
  const bmEnabled = data.education.bm
  const bmOnly = bmEnabled && scope === 'bm'
  const rounding = profile.preferences.rounding
  const years = [...new Set(data.semesters.map(item => item.year))]
  const semesters = data.semesters.filter(item => period === 'all' || (period === 'selected' ? item.id === semester?.id : item.year === Number(period)))
  const subjectRows = data.subjects.filter(subject => !bmOnly || data.assignments.some(item => item.subjectId === subject.id && item.bm))
  const assignments = data.assignments.filter(item => semesters.some(s => s.id === item.semesterId) &&
    (!bmOnly || item.bm) && (subjectIds.length === 0 || subjectIds.includes(item.subjectId)))
  const keys = new Set(assignments.map(item => item.id))
  const assessmentGrades = data.assessments.flatMap(item => keys.has(item.assignmentId) && item.personalGrade != null ? [item.personalGrade] : [])
  const trends = subjectIds.map((id, index) => ({
    key: 'subject' + id, name: data.subjects.find(item => item.id === id)?.name ?? '', color: seriesColors[index % seriesColors.length],
    dashed: index >= seriesColors.length,
  }))
  const first = data.semesters.find(item => item.id === firstId)
  const second = data.semesters.find(item => item.id === secondId)
  const comparable = first && second && first.id !== second.id
  const firstSubjects = data.assignments.filter(item => item.semesterId === firstId && (!bmOnly || item.bm))
  const secondSubjects = data.assignments.filter(item => item.semesterId === secondId && (!bmOnly || item.bm))
  const differences = subjectRows.filter(item => subjectIds.length === 0 || subjectIds.includes(item.id)).flatMap(subject => {
    const before = firstSubjects.find(item => item.subjectId === subject.id)?.stats
    const after = secondSubjects.find(item => item.subjectId === subject.id)?.stats
    return before?.personal != null && after?.personal != null ? [{ subject, before, after, delta: after.personal - before.personal }] : []
  }).sort((a, b) => b.delta - a.delta)
  const change = (first: number | null | undefined, second: number | null | undefined) => first != null && second != null ? second - first : null
  const matched = (item: Semester | undefined) => bmOnly ? item?.stats.bmMatched : item?.stats.overallMatched
  const personal = (item: Semester | undefined) => bmOnly ? item?.stats.bmPersonal : item?.stats.overallPersonal
  const comparisons = subjectIds.length === 0 ? semesters.map(item => ({
    name: item.number + '. Sem.', personal: matched(item)?.personal ?? null, classAverage: matched(item)?.classAverage ?? null,
  })) : assignments.map(item => ({
    name: item.semesterId === semester?.id && period === 'selected' ? data.subjects.find(s => s.id === item.subjectId)?.name ?? '' :
      (data.subjects.find(s => s.id === item.subjectId)?.name ?? '') + ' · ' + data.semesters.find(s => s.id === item.semesterId)?.number + '.',
    personal: item.stats.matched.personal, classAverage: item.stats.matched.classAverage,
  })).filter(item => item.personal != null)
  const classMode = metric !== 'personal'
  const personalMode = metric !== 'class'

  return <div className="page-stack">
    <PageIntro title="Analysen" description="Vergleiche deine Semester, verfolge einzelne Fächer und sieh, wie sich deine Noten verteilen." />
    <Panel title="Analysefilter">
      <div className="filter-grid">
        <Field label="Zeitraum"><Select value={period} onChange={event => setPeriod(event.target.value)}>
          <option value="all">Alle Semester</option><option value="selected">Ausgewähltes Semester</option>
          {years.map(year => <option key={year} value={year}>{year}. Lehrjahr</option>)}
        </Select></Field>
        {bmEnabled && <Field label="Fachbereich"><Select value={scope} onChange={event => { setScope(event.target.value); setSubjectIds([]) }}>
          <option value="all">Alle Fächer</option><option value="bm">Nur BM-Fächer</option>
        </Select></Field>}
        <Field label="Leistung"><Select value={metric} onChange={event => setMetric(event.target.value)}>
          <option value="both">Eigene Noten und Klassenvergleich</option><option value="personal">Eigene Noten</option><option value="class">Klassenvergleich</option>
        </Select></Field>
      </div>
      {subjectRows.length > 0 && <fieldset className="analytics-subjects"><legend>Fächer für die Detailanalyse</legend><div className="semester-checks">
        {subjectRows.map(subject => <Check key={subject.id} checked={subjectIds.includes(subject.id)}
          onChange={event => setSubjectIds(event.target.checked ? [...subjectIds, subject.id] : subjectIds.filter(id => id !== subject.id))}>{subject.name}</Check>)}
      </div></fieldset>}
    </Panel>
    <div className="dashboard-grid">
      {personalMode && <Panel title="Leistung über die Lehrzeit" description="Persönliche Semesterschnitte">
        <TrendChart rows={semesters.map(item => semesterRow(item, bmEnabled))} rounding={rounding} toggle
          series={semesterSeries(bmEnabled).filter(item => item.key === 'bmPersonal' || (!bmOnly && item.key === 'overallPersonal'))} />
      </Panel>}
      {classMode && <Panel title="Vergleich mit der Klasse" description="Gleiche Prüfungen für beide Reihen">
        <ComparisonChart rows={comparisons} rounding={rounding} />
        {assignments.length > 0 && <p className="chart-note">{assignments.reduce((sum, item) => sum + item.stats.matchedCount, 0)} von {assignments.reduce((sum, item) => sum + item.stats.assessments, 0)} Prüfungen mit beiden Werten</p>}
      </Panel>}
      {personalMode && <Panel title="Fachentwicklung" description="Wähle oben Fächer für den direkten Vergleich.">
        {trends.length ? <TrendChart rounding={rounding} series={trends} toggle rows={semesters.map(item => ({
          name: item.number + '. Sem.', ...Object.fromEntries(subjectIds.map(id => [
            'subject' + id, assignments.find(a => a.semesterId === item.id && a.subjectId === id)?.stats.personal ?? null,
          ])),
        }))} /> : <Empty title="Keine Fächer ausgewählt" />}
      </Panel>}
      {personalMode && <Panel title="Notenverteilung" description="Anzahl eigener Noten nach Notenbereich"><DistributionChart values={assessmentGrades} /></Panel>}
    </div>
    <Panel title="Semestervergleich" description="Fachänderungen berücksichtigen Fächer mit eigenen Noten in beiden Semestern.">
      <div className="form-grid">
        <Field label="Ausgangssemester"><Select value={firstId ?? ''} onChange={event => setFirstId(Number(event.target.value))}>
          {data.semesters.map(item => <option key={item.id} value={item.id}>{item.number}. Semester</option>)}
        </Select></Field>
        <Field label="Vergleichssemester"><Select value={secondId ?? ''} onChange={event => setSecondId(Number(event.target.value))}>
          {data.semesters.map(item => <option key={item.id} value={item.id}>{item.number}. Semester</option>)}
        </Select></Field>
      </div>
      {comparable ? <>
        <dl className="summary-list stats-list">
          {personalMode && <div><dt>{bmOnly ? 'BM-Schnitt' : 'Gesamtschnitt'}</dt><dd><Delta value={change(personal(first), personal(second))} rounding={rounding} /></dd></div>}
          {classMode && <div><dt>Änderung im Klassenvergleich</dt><dd><Delta value={change(matched(first)?.difference, matched(second)?.difference)} rounding={rounding} /></dd></div>}
          <div><dt>Erfasste Noten</dt><dd>{gradeLabel(first.stats.personalCount)} → {gradeLabel(second.stats.personalCount)}</dd></div>
          <div><dt>Abdeckung mit Klassenschnitt</dt><dd>{first.stats.classCount}/{first.stats.assessments} → {second.stats.classCount}/{second.stats.assessments}</dd></div>
        </dl>
        {personalMode && differences.length > 0 && <div className="table-scroll"><table className="data-table mobile-table">
          <thead><tr><th>Fach</th><th>{first.number}. Semester</th><th>{second.number}. Semester</th><th>Änderung</th></tr></thead>
          <tbody>{differences.map(row => <tr key={row.subject.id}><td data-label="Fach"><strong>{row.subject.name}</strong></td>
            <td data-label={first.number + '. Semester'}>{grade(row.before.personal, rounding)}</td>
            <td data-label={second.number + '. Semester'}>{grade(row.after.personal, rounding)}</td>
            <td data-label="Änderung"><Delta value={row.delta} rounding={rounding} /></td></tr>)}</tbody>
        </table></div>}
      </> : <Empty title="Wähle zwei verschiedene Semester" />}
    </Panel>
    {personalMode && <Panel title="Fachübersicht nach Semester" description="Ein Punkt steht für ein Fach ohne Zuweisung, ein Strich für ein zugewiesenes Fach ohne eigene Note.">
      {subjectRows.length ? <div className="table-scroll"><table className="data-table heatmap">
        <thead><tr><th>Fach</th>{semesters.map(item => <th key={item.id}>{item.number}. Sem.</th>)}</tr></thead>
        <tbody>{subjectRows.filter(subject => !subjectIds.length || subjectIds.includes(subject.id)).map(subject => <tr key={subject.id}>
          <td><strong>{subject.name}</strong></td>{semesters.map(item => {
            const assignment = assignments.find(a => a.subjectId === subject.id && a.semesterId === item.id)
            return <td key={item.id}>{assignment ? <Grade value={assignment.stats.personal} rounding={rounding} /> : <span aria-label="Keine Zuweisung" className="heatmap-empty">·</span>}</td>
          })}</tr>)}</tbody>
      </table></div> : <Empty title="Noch keine Fächer für die Übersicht" />}
    </Panel>}
  </div>
}
