import { Plus, Target, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useWorkspace } from '../app/workspace'
import { ButtonLink, Empty, ErrorNotice, Field, Input, PageIntro, Panel, Select } from '../components/shared'
import { Button } from '../components/ui/button'
import { api, ApiError } from '../lib/api'
import { decimal, grade } from '../lib/format'
import type { Simulation } from '../lib/types'

type TargetResult = { required: number; status: 'ALREADY_POSSIBLE' | 'REACHABLE' | 'IMPOSSIBLE' }
const feasibility = {
  ALREADY_POSSIBLE: 'Das Ziel ist selbst mit der Mindestnote 1.0 erreichbar.',
  REACHABLE: 'Das Ziel ist mit dem berechneten Schnitt erreichbar.',
  IMPOSSIBLE: 'Das Ziel ist mit diesen Gewichten selbst mit der Höchstnote 6.0 unerreichbar.',
}

export default function CalculatorPage() {
  const { data, semester } = useWorkspace()
  const [semesterId, setSemesterId] = useState(semester?.id)
  const available = data.assignments.filter(item => item.semesterId === semesterId)
  const [assignmentId, setAssignmentId] = useState(0)
  const assignment = available.find(item => item.id === assignmentId) ?? available[0]

  return <div className="page-stack">
    <PageIntro title="Notenrechner" description="Berechne die benötigten Noten für dein Ziel und simuliere den Einfluss weiterer Prüfungen." />
    <Panel title="Fach und Semester">
      <div className="form-grid">
        <Field label="Semester"><Select value={semesterId ?? ''} onChange={event => { setSemesterId(Number(event.target.value)); setAssignmentId(0) }}>
          {data.semesters.map(item => <option key={item.id} value={item.id}>{item.number}. Semester</option>)}
        </Select></Field>
        <Field label="Fach"><Select value={assignment?.id ?? ''} onChange={event => setAssignmentId(Number(event.target.value))}>
          {available.length === 0 && <option value="">Kein Fach verfügbar</option>}
          {available.map(item => <option key={item.id} value={item.id}>{data.subjects.find(subject => subject.id === item.subjectId)?.name}</option>)}
        </Select></Field>
      </div>
    </Panel>
    {assignment ? <CalculatorForms key={assignment.id} assignmentId={assignment.id} target={assignment.target} /> :
      <Panel title="Planung"><Empty icon={Target} title="Kein Fach im ausgewählten Semester" action={<ButtonLink to="/faecher">Zu den Fächern</ButtonLink>} /></Panel>}
  </div>
}

function CalculatorForms({ assignmentId, target }: { assignmentId: number; target: number | null }) {
  const { profile, data, addGrade } = useWorkspace()
  const rounding = profile.preferences.rounding
  const defaultWeight = String(profile.preferences.defaultWeight)
  const [weights, setWeights] = useState([defaultWeight])
  const [targetValue, setTargetValue] = useState(String(target ?? 5))
  const [targetResult, setTargetResult] = useState<TargetResult>()
  const [targetError, setTargetError] = useState<unknown>(null)
  const [targetBusy, setTargetBusy] = useState(false)
  const [rows, setRows] = useState([{ id: 0, grade: '', weight: defaultWeight }])
  const [nextId, setNextId] = useState(1)
  const [simulation, setSimulation] = useState<Simulation>()
  const [simulationError, setSimulationError] = useState<unknown>(null)
  const [simulationBusy, setSimulationBusy] = useState(false)
  const subject = data.subjects.find(item => item.id === data.assignments.find(a => a.id === assignmentId)?.subjectId)

  async function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setTargetResult(undefined)
    setTargetError(null)
    const goal = decimal(targetValue)
    const parsed = weights.map(decimal)
    if (goal == null || !(goal >= 1 && goal <= 6) || parsed.some(item => item == null || !(item > 0))) {
      setTargetError(new ApiError(400, 'validation_failed'))
      return
    }
    setTargetBusy(true)
    try { setTargetResult(await api<TargetResult>('/calculations/target', 'POST', { assignmentId, target: goal, weights: parsed })) }
    catch (failure) { setTargetError(failure) } finally { setTargetBusy(false) }
  }

  async function simulate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSimulation(undefined)
    setSimulationError(null)
    const hypotheses = rows.map(item => ({ grade: decimal(item.grade), weight: decimal(item.weight) }))
    if (hypotheses.some(item => item.grade == null || !(item.grade >= 1 && item.grade <= 6) || item.weight == null || !(item.weight > 0))) {
      setSimulationError(new ApiError(400, 'validation_failed'))
      return
    }
    setSimulationBusy(true)
    try { setSimulation(await api<Simulation>('/calculations/simulation', 'POST', { assignmentId, hypotheses })) }
    catch (failure) { setSimulationError(failure) } finally { setSimulationBusy(false) }
  }

  return <div className="dashboard-grid">
    <Panel title="Zielnote berechnen" description="Wie gut müssen deine übrigen Prüfungen ausfallen?">
      <form className="form-stack" onSubmit={calculate}>
        <div className="form-grid">
          <Field label="Gewünschter Fachschnitt"><Input required inputMode="decimal" value={targetValue} disabled={targetBusy}
            onChange={event => { setTargetValue(event.target.value); setTargetResult(undefined) }} /></Field>
          <Field label="Verbleibende Prüfungen"><Select disabled={targetBusy} value={weights.length} onChange={event => {
            setWeights(Array.from({ length: Number(event.target.value) }, (_, index) => weights[index] ?? defaultWeight))
            setTargetResult(undefined)
          }}>{Array.from({ length: 30 }, (_, index) => <option key={index + 1}>{index + 1}</option>)}</Select></Field>
        </div>
        <div className="form-grid">{weights.map((value, index) => <Field key={index} label={'Gewicht Prüfung ' + (index + 1)}>
          <Input required inputMode="decimal" value={value} disabled={targetBusy} onChange={event => {
            setWeights(weights.map((old, i) => i === index ? event.target.value : old))
            setTargetResult(undefined)
          }} /></Field>)}</div>
        {targetError != null && <ErrorNotice error={targetError} />}
        <Button type="submit" disabled={targetBusy}>Benötigten Schnitt berechnen</Button>
        {targetResult && <div className="calculation-result" role="status">
          <span>Benötigter Schnitt</span><strong>{grade(targetResult.required, rounding)}</strong><p>{feasibility[targetResult.status]}</p>
        </div>}
      </form>
    </Panel>
    <Panel title="Noten simulieren" description="Vorschau auf deinen Fach- und Semesterschnitt mit zusätzlichen Noten.">
      <form className="form-stack" onSubmit={simulate}>
        {rows.map((row, index) => <div className="hypothesis" key={row.id}>
          <Field label={'Hypothetische Note ' + (index + 1)}><Input required inputMode="decimal" value={row.grade} disabled={simulationBusy} onChange={event => {
            setRows(rows.map(item => item.id === row.id ? { ...item, grade: event.target.value } : item)); setSimulation(undefined)
          }} /></Field>
          <Field label="Gewichtung"><Input required inputMode="decimal" value={row.weight} disabled={simulationBusy} onChange={event => {
            setRows(rows.map(item => item.id === row.id ? { ...item, weight: event.target.value } : item)); setSimulation(undefined)
          }} /></Field>
          <Button variant="ghost" size="icon" disabled={rows.length === 1 || simulationBusy} aria-label={'Hypothetische Note ' + (index + 1) + ' entfernen'}
            onClick={() => { setRows(rows.filter(item => item.id !== row.id)); setSimulation(undefined) }}><Trash2 size={17} /></Button>
        </div>)}
        <div className="inline-actions">
          <Button variant="outline" size="sm" disabled={rows.length >= 30 || simulationBusy} onClick={() => {
            setRows([...rows, { id: nextId, grade: '', weight: defaultWeight }]); setNextId(nextId + 1); setSimulation(undefined)
          }}><Plus size={16} /> Prüfungszeile</Button>
          <Button variant="ghost" size="sm" disabled={simulationBusy} onClick={() => { setRows([{ id: 0, grade: '', weight: defaultWeight }]); setSimulation(undefined); setSimulationError(null) }}>Zurücksetzen</Button>
        </div>
        {simulationError != null && <ErrorNotice error={simulationError} />}
        <Button type="submit" disabled={simulationBusy}>Auswirkung berechnen</Button>
        {simulation && <div className="calculation-result" role="status">
          <dl className="summary-list">
            <div><dt>Fachschnitt</dt><dd>{grade(simulation.beforeSubject.personal, rounding)} → {grade(simulation.afterSubject.personal, rounding)}</dd></div>
            {data.education.bm && <div><dt>BM-Schnitt</dt><dd>{grade(simulation.beforeSemester.bmPersonal, rounding)} → {grade(simulation.afterSemester.bmPersonal, rounding)}</dd></div>}
            <div><dt>Gesamtschnitt</dt><dd>{grade(simulation.beforeSemester.overallPersonal, rounding)} → {grade(simulation.afterSemester.overallPersonal, rounding)}</dd></div>
          </dl>
          {!subject?.archived && <div className="inline-actions">{rows.map((item, index) => <Button key={item.id} variant="outline" size="sm" onClick={() =>
            addGrade({ assignmentId, personalGrade: decimal(item.grade) ?? undefined, weight: decimal(item.weight) ?? undefined })}>
            Note {index + 1} erfassen</Button>)}</div>}
        </div>}
      </form>
    </Panel>
  </div>
}
