import { ArrowDownRight, ArrowUpRight, BookOpen, Calculator, CalendarDays, ChartNoAxesColumn, Code2, FlaskConical, Globe, Languages, Palette, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cloneElement, isValidElement, useId, type ComponentProps, type CSSProperties, type ReactNode } from 'react'
import { labels, statuses } from '../locales/de-CH'
import { dateRange, grade, signed } from '../lib/format'
import { errorText } from '../lib/api'
import type { Rounding, Semester, Subject } from '../lib/types'
import { Button, buttonVariants } from './ui/button'

export function Brand() {
  return <span className="brand"><img src="/gradia.svg" alt="" width="38" height="38" /><span>Gradia</span></span>
}

export function PageIntro({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return <header className="page-intro"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{actions && <div className="inline-actions">{actions}</div>}</header>
}

export function Panel({ title, description, action, children, className = '' }:
  { title: string; description?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={'panel ' + className}>
    <header className="panel-header"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</header>
    {children}
  </section>
}

export function Empty({ title, detail, action, icon: Icon = ChartNoAxesColumn }:
  { title: string; detail?: string; action?: ReactNode; icon?: typeof BookOpen }) {
  return <div className="empty"><div className="empty-icon"><Icon size={22} /></div><strong>{title}</strong>
    {detail && <p>{detail}</p>}{action}</div>
}

export function ErrorNotice({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return <div className="notice notice-error" role="alert">{errorText(error)}
    {onRetry && <Button variant="outline" size="sm" onClick={onRetry}>{labels.retry}</Button>}</div>
}

export function Loading({ page = false }: { page?: boolean }) {
  if (page) return <div className="page-skeleton" role="status">
    <span className="sr-only">Gradia wird geladen …</span>
    <div aria-hidden="true" className="skeleton-heading" />
    <div aria-hidden="true" className="skeleton-banner" />
    <div aria-hidden="true" className="kpi-grid">{Array.from({ length: 4 }, (_, index) => <div className="skeleton-card" key={index} />)}</div>
  </div>
  return <div className="loading" role="status"><span className="spinner" /> Gradia wird geladen …</div>
}

export function Field({ label, help, error, children }: { label: string; help?: string; error?: string; children: ReactNode }) {
  const id = useId()
  const describedBy = [help ? id + '-help' : null, error ? id + '-error' : null].filter(Boolean).join(' ')
  const control = isValidElement<{ 'aria-describedby'?: string; 'aria-invalid'?: boolean }>(children) && describedBy
    ? cloneElement(children, { 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })
    : children
  return <div className="field"><label className="field-label"><span>{label}</span>{control}</label>
    {help && <small id={id + '-help'}>{help}</small>}
    {error && <small id={id + '-error'} className="field-error" role="alert">{error}</small>}</div>
}

export function Input(props: ComponentProps<'input'>) {
  return <input className="control" {...props} />
}

export function DateInput(props: ComponentProps<'input'>) {
  return <Input inputMode="numeric" placeholder="TT.MM.JJJJ" maxLength={10} {...props} />
}

export function Select(props: ComponentProps<'select'>) {
  return <span className="select-wrap"><select className="control" {...props} /></span>
}

export function Textarea(props: ComponentProps<'textarea'>) {
  return <textarea className="control" rows={3} {...props} />
}

export function Check({ children, ...props }: Omit<ComponentProps<'input'>, 'type'> & { children: ReactNode }) {
  return <label className="check"><input type="checkbox" {...props} /><span>{children}</span></label>
}

export function StatusBadge({ semester }: { semester: Semester }) {
  return <span className={'badge status-' + semester.status.toLowerCase()}>{statuses[semester.status]}</span>
}

export function SemesterLabel({ semester }: { semester: Semester }) {
  return <span className="date-label"><CalendarDays size={15} /> {dateRange(semester.startDate, semester.endDate)}</span>
}

const iconMap = { BOOK: BookOpen, CALCULATOR: Calculator, CODE: Code2, LANGUAGE: Languages, FLASK: FlaskConical, GLOBE: Globe, PALETTE: Palette }
export function SubjectMark({ subject }: { subject: Subject }) {
  const Icon = iconMap[subject.icon] ?? BookOpen
  return <span className="subject-mark" style={{ '--subject': subject.color } as CSSProperties}><Icon size={17} /></span>
}

export function Grade({ value, rounding = 'TWO' }: { value: number | null; rounding?: Rounding }) {
  const tone = value == null ? 'neutral' : value < 4 ? 'danger' : value < 4.5 ? 'warning' : value >= 5.5 ? 'success' : 'violet'
  return <span className={'grade grade-' + tone}>{grade(value, rounding)}</span>
}

export function Delta({ value, rounding }: { value: number | null; rounding?: Rounding }) {
  const Icon = value != null && value < 0 ? ArrowDownRight : ArrowUpRight
  return <span className={'delta ' + (value == null || value === 0 ? 'neutral' : value < 0 ? 'negative' : 'positive')}>
    {value != null && value !== 0 && <Icon size={13} />}{signed(value, rounding)}</span>
}

export function Kpi({ label, value, note, change, rounding = 'TWO', icon: Icon = TrendingUp, tone = 'violet' }:
  { label: string; value: number | null; note?: string; change?: number | null; rounding?: Rounding;
    icon?: typeof TrendingUp; tone?: string }) {
  return <div className="kpi"><div className="kpi-top"><span className={'metric-icon tone-' + tone}><Icon size={18} /></span>
    {change != null && <Delta value={change} rounding={rounding} />}</div>
    <div className="kpi-label">{label}</div><strong>{grade(value, rounding)}</strong>{note && <small>{note}</small>}</div>
}

export function ButtonLink({ to, children, secondary = false }: { to: string; children: ReactNode; secondary?: boolean }) {
  return <Link to={to} className={buttonVariants({ variant: secondary ? 'outline' : 'default' })}>{children}</Link>
}

export function ProgressRing({ value, label }: { value: number; label: string }) {
  const id = useId()
  return <div className="progress-ring" style={{ '--progress': value + '%' } as CSSProperties} role="img" aria-labelledby={id}>
    <span className="sr-only" id={id}>{label}</span><span aria-hidden="true">{value}%</span></div>
}
