import { BookOpen, CalendarDays, ChartNoAxesColumnIncreasing, ClipboardCheck, GraduationCap, Lightbulb, Plus, Target, TrendingUp, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useWorkspace } from '../app/workspace'
import { ComparisonChart, seriesColors, TrendChart } from '../components/charts'
import { ButtonLink, Empty, Kpi, PageIntro, Panel, ProgressRing, SemesterLabel, StatusBadge } from '../components/shared'
import { Button } from '../components/ui/button'
import { AssessmentTable, SubjectsTable } from '../features/tables'
import { grade, gradeLabel } from '../lib/format'
import type { Semester } from '../lib/types'
import { labels } from '../locales/de-CH'

export default function Dashboard() {
  const { data, profile, semester, assignments, addGrade, editSubject } = useWorkspace()
  const [matched, setMatched] = useState(false)
  const rounding = profile.preferences.rounding
  const bm = data.education.bm
  const actual = data.semesters.find(item => item.status === 'ACTIVE')
  const current = actual ?? data.semesters.find(item => item.id === data.defaultSemesterId)
  const start = data.semesters[0]?.startDate
  const end = data.semesters.find(item => item.number === data.education.years * 2)?.endDate
  const progress = start && end
    ? Math.max(0, Math.min(100, Math.round((Date.parse(data.today) - Date.parse(start)) / Math.max(1, Date.parse(end) - Date.parse(start)) * 100)))
    : 0
  const earlier = data.semesters.find(item => item.number === (semester?.number ?? 0) - 1)
  const stats = semester?.stats
  const previous = earlier?.stats
  const ids = new Set(assignments.map(item => item.id))
  const recent = data.assessments.filter(item => ids.has(item.assignmentId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5)
  const subjects = new Map(data.subjects.map(item => [item.id, item]))
  const comparison = assignments.map(item => ({
    name: subjects.get(item.subjectId)?.shortName || subjects.get(item.subjectId)?.name || '',
    personal: matched ? item.stats.matched.personal : item.stats.personal,
    classAverage: matched ? item.stats.matched.classAverage : item.stats.classAverage,
  }))
  const metrics = [
    { key: 'bmPersonal', count: 'bmPersonalSubjects', icon: GraduationCap, tone: 'violet', bm: true },
    { key: 'overallPersonal', count: 'overallPersonalSubjects', icon: TrendingUp, tone: 'violet', bm: false },
    { key: 'bmClass', count: 'bmClassSubjects', icon: UsersRound, tone: 'blue', bm: true },
    { key: 'overallClass', count: 'overallClassSubjects', icon: ChartNoAxesColumnIncreasing, tone: 'blue', bm: false },
  ] as const
  const strongest = assignments.filter(item => item.stats.personal != null)
    .sort((a, b) => b.stats.personal! - a.stats.personal!)[0]
  const below = assignments.filter(item => item.stats.personal != null && item.stats.personal < 4)
  const uncovered = assignments.filter(item => item.stats.personal == null).length
  const bestMatch = assignments.filter(item => item.stats.matched.difference != null)
    .sort((a, b) => Math.abs(b.stats.matched.difference!) - Math.abs(a.stats.matched.difference!))[0]
  const improvement = assignments.flatMap(item => {
    const prev = data.assignments.find(candidate => candidate.semesterId === earlier?.id && candidate.subjectId === item.subjectId)
    if (item.stats.personal == null || prev?.stats.personal == null) return []
    const change = item.stats.personal - prev.stats.personal
    return change > 0 ? [{ item, change }] : []
  }).sort((a, b) => b.change - a.change)[0]

  return <div className="page-stack">
    <PageIntro title={'Hallo, ' + profile.firstName + '!'} description="Hier siehst du deine Noten und deinen Fortschritt im ausgewählten Semester." />
    <section className="semester-hero">
      <div className="hero-info"><div className="hero-kicker"><CalendarDays size={17} /> {actual ? 'Deine Ausbildung' : 'Dein Ausbildungszeitraum'}</div>
        <div className="hero-heading"><h2>{current ? current.number + '. Semester' : 'Deine Semester'}</h2>{current && <StatusBadge semester={current} />}</div>
        {current && <SemesterLabel semester={current} />}
        <Button className="hero-button" onClick={() => addGrade()}><Plus size={17} />{labels.addGrade}</Button>
      </div>
      <div className="hero-progress"><ProgressRing value={progress} label={progress + ' Prozent der Lehrzeit verstrichen'} />
        <div><strong>{current ? current.year + '. Lehrjahr' : data.education.years + ' Lehrjahre'}</strong><span>{progress}% der Lehrzeit verstrichen</span></div>
      </div>
    </section>
    <section aria-label="Semesterkennzahlen" className="kpi-grid">
      {metrics.filter(item => !item.bm || bm).map(item => {
        const value = stats?.[item.key] ?? null
        const prior = previous?.[item.key]
        const count = stats?.[item.count] ?? 0
        const target = item.key === 'overallPersonal' ? semester?.overallTarget : item.key === 'bmPersonal' ? semester?.bmTarget : null
        return <Kpi key={item.key} label={labels[item.key]} value={value} rounding={rounding} tone={item.tone} icon={item.icon}
          change={value != null && prior != null ? value - prior : null}
          note={(count === 1 ? '1 Fach' : count + ' Fächer') + (target == null ? '' : ' · Ziel ' + grade(target, rounding))} />
      })}
      {!bm && <>
        <div className="kpi"><span className="metric-icon tone-green"><ClipboardCheck size={18} /></span><div className="kpi-label">Erfasste Noten</div>
          <strong>{stats?.personalCount ?? 0}</strong><small>{stats?.assessments ?? 0} Prüfungen</small></div>
        <div className="kpi"><span className="metric-icon tone-amber"><BookOpen size={18} /></span><div className="kpi-label">Fächer</div>
          <strong>{assignments.length}</strong><small>{uncovered} ohne eigene Note</small></div>
      </>}
    </section>
    <div className="dashboard-grid">
      <Panel title="Notenentwicklung" description="Durchschnitte über deine Semester">
        <TrendChart rows={data.semesters.map(item => semesterRow(item, bm))} series={semesterSeries(bm)} rounding={rounding} toggle />
      </Panel>
      <Panel title="Fächervergleich" description={matched ? 'Nur Prüfungen mit beiden Werten' : 'Verfügbare eigene Noten und Klassenschnitte'}
        action={<Button variant={matched ? 'default' : 'outline'} size="sm" aria-pressed={matched} onClick={() => setMatched(!matched)}>Gleiche Prüfungen</Button>}>
        <ComparisonChart rows={comparison} rounding={rounding} />
        {stats && stats.assessments > 0 && <p className="chart-note">{stats.classCount} von {stats.assessments} Prüfungen mit Klassenschnitt · {stats.matchedCount} mit beiden Werten</p>}
      </Panel>
    </div>
    <Panel title="Fächer im Semester" action={<Button variant="outline" size="sm" onClick={() => editSubject()}><Plus size={16} /> Fach erstellen</Button>}>
      {assignments.length ? <SubjectsTable items={assignments} /> : <Empty title="Dein Semester ist noch leer" detail="Erstelle ein Fach, um deine erste Note zu erfassen." icon={BookOpen} />}
    </Panel>
    <div className="dashboard-grid bottom-grid">
      <Panel title="Zuletzt erfasste Prüfungen" action={<Link to="/noten" className="text-link">Alle Noten</Link>}>
        {recent.length ? <AssessmentTable items={recent} actions={false} /> : <Empty title="Noch keine Prüfungen erfasst" action={<Button variant="outline" size="sm" onClick={() => addGrade()}>Note hinzufügen</Button>} />}
      </Panel>
      <Panel title="Auf einen Blick">
        {strongest || uncovered || stats?.assessments ? <ul className="insights">
          {strongest && <li><Target size={17} /><span>Stärkstes Fach <strong>{subjects.get(strongest.subjectId)?.name} · {grade(strongest.stats.personal, rounding)}</strong></span></li>}
          {improvement && <li><TrendingUp size={17} /><span>Grösste Verbesserung <strong>{subjects.get(improvement.item.subjectId)?.name} · +{grade(improvement.change, rounding)}</strong></span></li>}
          {bestMatch && <li><UsersRound size={17} /><span>Grösste Abweichung zur Klasse <strong>{subjects.get(bestMatch.subjectId)?.name} · {grade(bestMatch.stats.matched.difference, rounding)}</strong></span></li>}
          {below.length > 0 && <li><Lightbulb size={17} /><span>Unter 4.0 <strong>{below.map(item => subjects.get(item.subjectId)?.name).join(', ')}</strong></span></li>}
          {uncovered > 0 && <li><BookOpen size={17} /><span>{uncovered === 1 ? '1 Fach ohne Note' : uncovered + ' Fächer ohne Note'}</span></li>}
          {stats && stats.assessments > stats.classCount && <li><ClipboardCheck size={17} /><span>{stats.assessments - stats.classCount} Prüfungen ohne Klassenschnitt</span></li>}
          {stats && stats.personalCount > 0 && <li><ClipboardCheck size={17} /><span>{gradeLabel(stats.personalCount)} im Semester</span></li>}
        </ul> : <Empty title="Noch keine Auswertung möglich" icon={Lightbulb} action={<ButtonLink to="/faecher" secondary>Fächer ansehen</ButtonLink>} />}
      </Panel>
    </div>
  </div>
}

export function semesterRow(item: Semester, bm: boolean) {
  const { bmPersonal, bmClass, overallPersonal, overallClass } = item.stats
  return { name: item.number + '. Sem.', overallPersonal, overallClass, bmPersonal: bm ? bmPersonal : null, bmClass: bm ? bmClass : null }
}

export function semesterSeries(bm: boolean) {
  return [
    { key: 'overallPersonal', name: labels.overallPersonal, color: seriesColors[0] },
    { key: 'overallClass', name: labels.overallClass, color: seriesColors[1], dashed: true },
    ...(bm ? [
      { key: 'bmPersonal', name: labels.bmPersonal, color: seriesColors[2] },
      { key: 'bmClass', name: labels.bmClass, color: seriesColors[3], dashed: true },
    ] : []),
  ]
}
