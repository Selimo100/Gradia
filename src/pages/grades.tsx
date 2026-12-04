import { BookOpen, Plus, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useWorkspace } from '../app/workspace'
import { Check, DateInput, Empty, Field, Grade, Input, PageIntro, Panel, Select, SubjectMark } from '../components/shared'
import { Button } from '../components/ui/button'
import { AssessmentTable } from '../features/tables'
import type { Assessment, Kind } from '../lib/types'
import { gradeLabel, parseSwissDate } from '../lib/format'
import { kinds, labels } from '../locales/de-CH'

const pageSize = 25

export default function Grades() {
  const workspace = useWorkspace()
  return <GradeList key={workspace.semester?.id} />
}

function GradeList() {
  const { data, semester, assignments, addGrade, profile } = useWorkspace()
  const storageKey = 'gradia-grade-filters-' + profile.id + '-' + semester?.id
  const [filters, setFilters] = useState(() => {
    const initial = { view: 'all' as 'all' | 'subject', query: '', subjectId: '', kind: '', missing: false, from: '', to: '', sort: 'latest' }
    try { return { ...initial, ...JSON.parse(sessionStorage.getItem(storageKey) || '{}') } as typeof initial }
    catch { return initial }
  })
  const [page, setPage] = useState(0)
  const { view, query, subjectId, kind, missing, from, to, sort } = filters
  useEffect(() => { sessionStorage.setItem(storageKey, JSON.stringify(filters)) }, [storageKey, filters])
  function filter<K extends keyof typeof filters>(key: K, value: (typeof filters)[K]) {
    setFilters(previous => ({ ...previous, [key]: value }))
    setPage(0)
  }
  const subjects = new Map(data.subjects.map(item => [item.id, item]))
  const assigned = new Map(assignments.map(item => [item.id, item]))
  const activeQuery = query.trim().toLocaleLowerCase('de-CH')
  const startDate = parseSwissDate(from)
  const endDate = parseSwissDate(to)
  const rows = data.assessments.filter(item => {
    const assignment = assigned.get(item.assignmentId)
    if (!assignment || (subjectId && assignment.subjectId !== Number(subjectId))) return false
    const search = item.title + ' ' + item.notes + ' ' + (subjects.get(assignment.subjectId)?.name ?? '')
    return search.toLocaleLowerCase('de-CH').includes(activeQuery) && (!kind || item.kind === kind)
      && (!missing || item.classAverage == null) && (!startDate || item.assessmentDate >= startDate) && (!endDate || item.assessmentDate <= endDate)
  }).sort((a, b) => sort === 'grade' ? (b.personalGrade ?? -1) - (a.personalGrade ?? -1)
    : sort === 'title' ? a.title.localeCompare(b.title, 'de-CH')
    : sort === 'earliest' ? a.assessmentDate.localeCompare(b.assessmentDate)
    : b.assessmentDate.localeCompare(a.assessmentDate) || b.id - a.id)
  const last = Math.max(0, Math.ceil(rows.length / pageSize) - 1)
  const safePage = Math.min(last, page)
  const grouped = new Map<number, Assessment[]>()
  for (const item of rows) {
    const existing = grouped.get(item.assignmentId) ?? []
    existing.push(item)
    grouped.set(item.assignmentId, existing)
  }

  return <div className="page-stack">
    <PageIntro title={labels.grades} description="Verwalte die Prüfungen, Noten und Klassenschnitte im gewählten Semester." />
    <Panel title="Prüfungen filtern">
      <div className="filter-grid">
        <Field label="Suchen"><div className="search-input"><Search size={17} /><Input value={query} onChange={event => filter('query', event.target.value)} placeholder="Prüfung oder Fach" /></div></Field>
        <Field label="Fach"><Select value={subjectId} onChange={event => filter('subjectId', event.target.value)}>
          <option value="">Alle Fächer</option>{assignments.map(item => <option key={item.id} value={item.subjectId}>{subjects.get(item.subjectId)?.name}</option>)}
        </Select></Field>
        <Field label="Prüfungsart"><Select value={kind} onChange={event => filter('kind', event.target.value)}>
          <option value="">Alle Arten</option>{(Object.keys(kinds) as Kind[]).map(item => <option key={item} value={item}>{kinds[item]}</option>)}
        </Select></Field>
        <Field label="Sortieren"><Select value={sort} onChange={event => filter('sort', event.target.value)}>
          <option value="latest">Neuste zuerst</option><option value="earliest">Älteste zuerst</option>
          <option value="grade">Beste Note zuerst</option><option value="title">Titel A–Z</option>
        </Select></Field>
        <Field label="Datum ab"><DateInput value={from} onChange={event => filter('from', event.target.value)} /></Field>
        <Field label="Datum bis"><DateInput value={to} onChange={event => filter('to', event.target.value)} /></Field>
        <Check checked={missing} onChange={event => filter('missing', event.target.checked)}>Ohne Klassenschnitt</Check>
      </div>
    </Panel>
    <div className="inline-actions" aria-label="Ansicht">
      <Button variant={view === 'all' ? 'default' : 'outline'} aria-pressed={view === 'all'} onClick={() => filter('view', 'all')}>Alle Prüfungen</Button>
      <Button variant={view === 'subject' ? 'default' : 'outline'} aria-pressed={view === 'subject'} onClick={() => filter('view', 'subject')}>Nach Fach</Button>
    </div>
    {view === 'all' ? <Panel title="Prüfungen" description={rows.length + (rows.length === 1 ? ' Eintrag' : ' Einträge')}
      action={<Button variant="outline" size="sm" onClick={() => addGrade()}><Plus size={16} />{labels.addGrade}</Button>}>
      {rows.length ? <AssessmentTable items={rows.slice(safePage * pageSize, (safePage + 1) * pageSize)} showNotes /> :
        <Empty title="Keine passenden Prüfungen" detail="Passe deine Filter an oder erfasse eine Prüfung." />}
      {last > 0 && <div className="pagination"><Button size="sm" variant="outline" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>Zurück</Button>
        <span>Seite {safePage + 1} von {last + 1}</span><Button variant="outline" size="sm" disabled={safePage === last} onClick={() => setPage(safePage + 1)}>Weiter</Button></div>}
    </Panel> : <div className="page-stack">
      {assignments.filter(item => !subjectId || item.subjectId === Number(subjectId)).map(item => {
        const subject = subjects.get(item.subjectId)
        if (!subject) return null
        const items = grouped.get(item.id) ?? []
        return <details key={item.id} className="panel grade-group" open>
          <summary><SubjectMark subject={subject} /><div><strong>{subject.name}</strong><small>{gradeLabel(item.stats.personalCount)} · {item.stats.assessments} Prüfungen{item.bm && data.education.bm ? ' · BM' : ''}</small></div>
            <div className="group-scores"><span>Eigener Schnitt <Grade value={item.stats.personal} rounding={profile.preferences.rounding} /></span>
              <span>Klassenschnitt <Grade value={item.stats.classAverage} rounding={profile.preferences.rounding} /></span></div></summary>
          <AssessmentTable items={items} showSubject={false} showNotes />
          {!subject.archived && <Button variant="outline" size="sm" onClick={() => addGrade({ assignmentId: item.id })}><Plus size={16} />{labels.addGrade}</Button>}
        </details>
      })}
      {!assignments.length && <Panel title="Fächer"><Empty icon={BookOpen} title="Noch keine Fächer im Semester" /></Panel>}
    </div>}
  </div>
}
