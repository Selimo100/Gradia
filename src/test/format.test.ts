import { describe, expect, it } from 'vitest'
import { decimal, grade, parseSwissDate, signed, swissDate } from '../lib/format'

describe('Swiss formatting and numeric input', () => {
  it('accepts dots and commas and rejects invalid decimal syntax', () => {
    expect(decimal(' 5,25 ')).toBe(5.25)
    expect(decimal('5.25')).toBe(5.25)
    expect(decimal('0,25')).toBe(0.25)
    expect(decimal('')).toBeNull()
    for (const invalid of ['5.2.5', '1e2', '5.12345', '6foo', '-1']) expect(decimal(invalid)).toBeNaN()
  })

  it('uses the Swiss date order and rejects rolled-over dates', () => {
    expect(swissDate('2028-02-29')).toBe('29.02.2028')
    expect(parseSwissDate('29.02.2028')).toBe('2028-02-29')
    expect(parseSwissDate('29022028')).toBe('2028-02-29')
    expect(parseSwissDate('29.02.2027')).toBeNull()
    expect(parseSwissDate('31.04.2027')).toBeNull()
  })

  it('rounds only for display and renders missing grades as a dash', () => {
    expect(grade(5.2142857)).toBe('5.21')
    expect(grade(5.25, 'ONE')).toBe('5.3')
    expect(grade(5.25, 'HALF')).toBe('5.5')
    expect(grade(null)).toBe('—')
    expect(grade(Infinity)).toBe('—')
    expect(signed(0.25)).toBe('+0.25')
    expect(signed(-0.25, 'HALF')).toBe('-0.5')
  })
})
