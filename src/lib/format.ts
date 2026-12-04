import { locale } from '../locales/de-CH'
import type { Rounding } from './types'

const gradeFormats = new Map<number, Intl.NumberFormat>()
export function grade(value: number | null | undefined, rounding: Rounding = 'TWO') {
  if (value == null || !Number.isFinite(value)) return '—'
  const digits = rounding === 'TWO' ? 2 : 1
  if (!gradeFormats.has(digits)) {
    gradeFormats.set(digits, new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }))
  }
  const roundedValue = rounding === 'HALF' ? Math.sign(value) * Math.round(Math.abs(value) * 2) / 2 : value
  return gradeFormats.get(digits)!.format(roundedValue)
}
export function signed(value: number | null, rounding: Rounding = 'TWO') {
  return value != null && value > 0 ? '+' + grade(value, rounding) : grade(value, rounding)
}
export function swissDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split('-')
  return [day, month, year].join('.')
}
export function parseSwissDate(value: string) {
  const text = value.trim()
  const swiss = /^(\d{2})\.?(\d{2})\.?(\d{4})$/.exec(text)
  const iso = swiss ? swiss[3] + '-' + swiss[2] + '-' + swiss[1] : text
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null
  const timestamp = Date.parse(iso)
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === iso ? iso : null
}
export function decimal(value: FormDataEntryValue | string | null) {
  const text = String(value ?? '').trim()
  if (text === '') return null
  return /^\d{1,5}(?:[.,]\d{1,4})?$/.test(text) ? Number(text.replace(',', '.')) : Number.NaN
}
export function dateRange(start: string, end: string) {
  return swissDate(start) + ' – ' + swissDate(end)
}
export function gradeLabel(count: number) {
  return count === 1 ? '1 Note' : count + ' Noten'
}
