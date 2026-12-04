import { useId, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { grade } from '../lib/format'
import type { Rounding } from '../lib/types'
import { Empty } from './shared'

type ChartRow = { name: string; [key: string]: number | string | null | undefined }
export type Series = { key: string; name: string; color: string; dashed?: boolean }
export const seriesColors = ['var(--chart-own)', 'var(--chart-class)', 'var(--chart-alt)', 'var(--chart-fourth)']

export function TrendChart({ rows, series, rounding, toggle = false, target }: {
  rows: ChartRow[]; series: Series[]; rounding: Rounding; toggle?: boolean; target?: number | null
}) {
  const [hidden, setHidden] = useState<string[]>([])
  const id = useId()
  const active = series.filter(item => !hidden.includes(item.key))
  const hasValues = rows.some(row => series.some(item => row[item.key] != null))
  if (!hasValues) return <Empty title="Noch keine Entwicklung verfügbar" detail="Sobald Noten erfasst sind, erscheint hier der Verlauf." />
  return <>
    {toggle && <div className="chart-toggles">{series.map(item =>
      <button className="chart-toggle" key={item.key} type="button" aria-pressed={!hidden.includes(item.key)}
        onClick={() => setHidden(hidden.includes(item.key) ? hidden.filter(key => key !== item.key) : [...hidden, item.key])}>
        <span style={{ background: item.color }} />{item.name}
      </button>)}</div>}
    {active.length === 0 ? <Empty title="Keine Datenreihe ausgewählt" detail="Aktiviere eine Reihe, um den Verlauf zu sehen." /> :
      <div className="chart-frame" role="group" aria-labelledby={id}>
        <span className="sr-only" id={id}>{rows.map(row => row.name + ': ' + active.map(item =>
          item.name + ' ' + grade(typeof row[item.key] === 'number' ? row[item.key] as number : null, rounding)).join(', ')).join('. ')}</span>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 14, right: 12, bottom: 3, left: -17 }} accessibilityLayer>
            <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
            <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} minTickGap={20} />
            <YAxis domain={[1, 6]} ticks={[1, 2, 3, 4, 5, 6]} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} />
            <ReferenceLine y={4} stroke="var(--chart-class)" strokeDasharray="4 5" />
            {target != null && <ReferenceLine y={target} stroke="var(--chart-alt)" strokeDasharray="3 4" label="Ziel" />}
            <Tooltip formatter={value => grade(Number(value), rounding)} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10 }} />
            {!toggle && <Legend />}
            {active.map(item => <Line key={item.key} type="linear" name={item.name} dataKey={item.key} stroke={item.color}
              strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 6 }} strokeDasharray={item.dashed ? '5 5' : undefined} isAnimationActive={false} />)}
          </LineChart>
        </ResponsiveContainer>
      </div>}
  </>
}

export function ComparisonChart({ rows, rounding }: { rows: ChartRow[]; rounding: Rounding }) {
  const id = useId()
  if (!rows.some(row => row.personal != null || row.classAverage != null)) return <Empty title="Noch keine Vergleichswerte" detail="Erfasse Noten und Klassenschnitte, um deine Fächer zu vergleichen." />
  return <div className="bar-frame" role="group" aria-labelledby={id} style={{ height: Math.max(235, rows.length * 39 + 65) }}>
    <span className="sr-only" id={id}>{rows.map(row => row.name + ': Eigene Note ' + grade(row.personal as number | null, rounding)
      + ', Klassenschnitt ' + grade(row.classAverage as number | null, rounding)).join('. ')}</span>
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={rows} layout="vertical" margin={{ right: 14 }} accessibilityLayer>
        <CartesianGrid stroke="var(--border)" horizontal={false} />
        <XAxis type="number" domain={[1, 6]} ticks={[1, 2, 3, 4, 5, 6]} tick={{ fill: 'var(--muted)', fontSize: 12 }} />
        <YAxis type="category" width={100} dataKey="name" tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
        <Tooltip formatter={value => grade(Number(value), rounding)} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)' }} />
        <Legend />
        <ReferenceLine x={4} stroke="var(--chart-class)" strokeDasharray="3 4" />
        <Bar dataKey="personal" name="Eigene Noten" fill={seriesColors[0]} radius={[0, 4, 4, 0]} barSize={11} isAnimationActive={false} />
        <Bar dataKey="classAverage" name="Klassenschnitt" fill={seriesColors[1]} radius={[0, 4, 4, 0]} barSize={11} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  </div>
}

export function DistributionChart({ values }: { values: number[] }) {
  if (values.length === 0) return <Empty title="Noch keine Verteilung verfügbar" detail="Deine erfassten Noten werden nach Notenbereich gruppiert." />
  const ranges = [1, 4, 4.5, 5, 5.5]
  const names = ['1–<4', '4–<4.5', '4.5–<5', '5–<5.5', '5.5–6']
  const data = ranges.map((min, i) => ({ name: names[i], count: values.filter(value => value >= min && (i === 4 || value < ranges[i + 1])).length }))
  return <div className="chart-frame" role="group" aria-label={data.map(row => row.name + ': ' + row.count + ' Noten').join('. ')}>
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 9, right: 10, left: -17, bottom: 3 }} accessibilityLayer>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis dataKey="name" tick={{ fill: 'var(--muted)', fontSize: 12 }} />
        <YAxis allowDecimals={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} />
        <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)' }} />
        <Bar dataKey="count" name="Noten" maxBarSize={52} fill={seriesColors[0]} radius={[5, 5, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  </div>
}
