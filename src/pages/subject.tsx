import { CalendarDays, Pencil, Plus, Target, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useWorkspace } from '../app/workspace'
import { seriesColors, TrendChart } from '../components/charts'
import { ButtonLink, Check, Delta, Empty, Kpi, PageIntro, Panel, SubjectMark } from '../components/shared'
import { Button } from '../components/ui/button'
import { AssessmentTable } from '../features/tables'
import { grade, swissDate } from '../lib/format'
import { labels } from '../locales/de-CH'

export default function Subject() {
  const { subjectId } = useParams()
  const { data, semester, profile, addGrade, editSubject } = useWorkspace()
  const [scope, setScope] = useState<'semester' | 'all'>('semester')
  const [cumulative, setCumulative] = useState(false)
  const subject = data.subjects.find(item => item.id === Number(subjectId))
  if (!subject) return <Empty title="Fach nicht gefunden" action={<ButtonLink to="/faecher">Zu den Fächern</ButtonLink>} />
  const category = data.categories.find(item => item.id === subject.categoryId)
  const history = data.assignments.filter(item => item.subjectId === subject.id)
  const assignment = history.find(item => item.semesterId === semester?.id)
  const ids = new Set(scope === 'all' ? history.map(item => item.id) : [assignment?.id])
  const assessments = data.assessments.filter(item => ids.has(item.assignmentId))
  const stats = scope === 'all' ? data.subjectHistory[subject.id] : assignment?.stats
  const rounding = profile.preferences.rounding

  return <div className="page-stack">
    <div className="subject-title"><SubjectMark subject={subject} /><PageIntro title={subject.name}
      description={[category?.name, subject.description, subject.archived && 'Archiviert'].filter(Boolean).join(' · ')}
      actions={<><Button variant="outline" onClick={() => editSubject({ subject })}><Pencil size={16} /> Bearbeiten</Button>
        {assignment && !subject.archived && <Button onClick={() => addGrade({ assignmentId: assignment.id })}><Plus size={17} />{labels.addGrade}</Button>}</>} /></div>
    <div className="inline-actions">
      <Button variant={scope === 'semester' ? 'default' : 'outline'} aria-pressed={scope === 'semester'} onClick={() => setScope('semester')}><CalendarDays size={16} />
        {semester ? semester.number + '. Semester' : 'Semester'}</Button>
      <Button variant={scope === 'all' ? 'default' : 'outline'} aria-pressed={scope === 'all'} onClick={() => setScope('all')}>Gesamte Lehrzeit</Button>
      {scope === 'semester' && assignment?.bm && data.education.bm && <span className="badge badge-violet">BM-relevant</span>}
    </div>
    <div className="kpi-grid">
      <Kpi label="Eigener Schnitt" value={stats?.personal ?? null} note={(stats?.personalCount ?? 0) + ' erfasste Noten'} rounding={rounding} />
      <Kpi label="Klassenschnitt" value={stats?.classAverage ?? null} note={(stats?.classCount ?? 0) + ' Prüfungen mit Klassenschnitt'} rounding={rounding} icon={UsersRound} tone="blue" />
      <Kpi label="Vergleich mit der Klasse" value={stats?.matched.difference ?? null} note={(stats?.matchedCount ?? 0) + ' Prüfungen mit beiden Werten'} rounding={rounding} icon={UsersRound} tone="green" />
      <Kpi label="Zielnote" value={scope === 'semester' ? assignment?.target ?? null : null} rounding={rounding} icon={Target} tone="amber"
        note={scope === 'semester' ? 'Im Semester festgelegt' : 'Ziele gelten pro Semester'} />
    </div>
    <div className="dashboard-grid">
      <Panel title="Notenentwicklung" description="Prüfungen nach Datum"
        action={scope === 'semester' && <Check checked={cumulative} onChange={event => setCumulative(event.target.checked)}>Laufender Schnitt</Check>}>
        <TrendChart rounding={rounding} target={scope === 'semester' ? assignment?.target : null}
          rows={assessments.map(item => ({ name: swissDate(item.assessmentDate), personal: item.personalGrade, classAverage: item.classAverage, cumulative: item.cumulativeAverage }))}
          series={[{ key: 'personal', name: 'Eigene Note', color: seriesColors[0] }, { key: 'classAverage', name: 'Klassenschnitt', color: seriesColors[1], dashed: true },
            ...(cumulative && scope === 'semester' ? [{ key: 'cumulative', name: 'Laufender Schnitt', color: seriesColors[2] }] : [])]} />
      </Panel>
      <Panel title="Entwicklung nach Semester">
        <TrendChart rounding={rounding} rows={data.semesters.map(item => {
          const row = history.find(a => a.semesterId === item.id)
          return { name: item.number + '. Sem.', personal: row?.stats.personal, classAverage: row?.stats.classAverage, target: row?.target }
        })} series={[
          { key: 'personal', name: 'Eigener Schnitt', color: seriesColors[0] },
          { key: 'classAverage', name: 'Klassenschnitt', color: seriesColors[1], dashed: true },
          { key: 'target', name: 'Zielnote', color: seriesColors[2], dashed: true },
        ]} />
      </Panel>
    </div>
    {stats && stats.assessments > 0 && <Panel title="Fachstatistik">
      <dl className="summary-list stats-list">
        {stats.personalCount > 0 && <>
          <div><dt>Beste Note</dt><dd>{grade(stats.highest)}</dd></div><div><dt>Tiefste Note</dt><dd>{grade(stats.lowest)}</dd></div>
          <div><dt>Genügende Noten</dt><dd>{stats.passed}</dd></div><div><dt>Ungenügende Noten</dt><dd>{stats.belowPassing}</dd></div>
          <div><dt>Notengewicht gesamt</dt><dd>{stats.totalWeight}</dd></div>
        </>}
        <div><dt>Prüfungen mit Klassenschnitt</dt><dd>{stats.classCount} von {stats.assessments}</dd></div>
        <div><dt>Vergleich bei gleichen Prüfungen</dt><dd><Delta value={stats.matched.difference} rounding={rounding} /></dd></div>
      </dl>
    </Panel>}
    <Panel title="Prüfungsverlauf"><AssessmentTable showSubject={false} showNotes items={[...assessments].reverse()} /></Panel>
  </div>
}
