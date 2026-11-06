import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  firstError, isNonNegativeInt, isPositiveInt, todayLocal,
  validateEmail, validateNotPast, validatePassword, validatePhone, validateRequired,
} from './validators'

afterEach(() => vi.useRealTimers())

describe('todayLocal', () => {
  it('uses the local date, not the UTC date (VN morning case)', () => {
    vi.useFakeTimers()
    // 2026-11-06 00:30 local: in a timezone ahead of UTC the UTC date would still be the previous day.
    vi.setSystemTime(new Date(2026, 10, 6, 0, 30, 0))
    expect(todayLocal()).toBe('2026-11-06')
  })

  it('zero-pads month and day', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 5, 12, 0, 0))
    expect(todayLocal()).toBe('2026-01-05')
  })
})

describe('numbers', () => {
  it('isPositiveInt', () => {
    expect(isPositiveInt('5')).toBe(true)
    expect(isPositiveInt(1)).toBe(true)
    for (const v of ['0', '-1', '1.5', '', ' ', 'abc']) expect(isPositiveInt(v)).toBe(false)
  })
  it('isNonNegativeInt', () => {
    expect(isNonNegativeInt('0')).toBe(true)
    expect(isNonNegativeInt('30')).toBe(true)
    for (const v of ['-1', '1.5', '', 'x']) expect(isNonNegativeInt(v)).toBe(false)
  })
})

describe('validatePhone (BE rule 1005: 10-15 digits)', () => {
  it('accepts 10-15 digits and trims', () => {
    expect(validatePhone('0912345678')).toBe('')
    expect(validatePhone(' 0912345678 ')).toBe('')
    expect(validatePhone('1'.repeat(15))).toBe('')
  })
  it('rejects too short, too long, non-digits', () => {
    for (const v of ['091234567', '1'.repeat(16), '09123abc78', '0912 345 678', '']) {
      expect(validatePhone(v)).not.toBe('')
    }
  })
})

describe('validatePassword (BE rule 1004: >= 8 chars)', () => {
  it('boundary', () => {
    expect(validatePassword('1234567')).not.toBe('')
    expect(validatePassword('12345678')).toBe('')
  })
})

describe('validateEmail', () => {
  it('empty is allowed (optional field)', () => expect(validateEmail('')).toBe(''))
  it('accepts a normal address', () => expect(validateEmail('a@b.vn')).toBe(''))
  it('rejects malformed', () => {
    for (const v of ['abc', 'a@b', '@b.vn', 'a b@c.vn']) expect(validateEmail(v)).not.toBe('')
  })
})

describe('validateRequired', () => {
  it('whitespace-only counts as empty', () => {
    expect(validateRequired('   ', 'họ tên')).toContain('họ tên')
    expect(validateRequired('An', 'họ tên')).toBe('')
  })
})

describe('validateNotPast', () => {
  it('requires a value', () => expect(validateNotPast('', 'Ngày hẹn')).toContain('Ngày hẹn'))
  it('rejects yesterday, accepts today and later', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 10, 6, 9, 0, 0))
    expect(validateNotPast('2026-11-05', 'Ngày hẹn')).not.toBe('')
    expect(validateNotPast('2026-11-06', 'Ngày hẹn')).toBe('')
    expect(validateNotPast('2026-12-01', 'Ngày hẹn')).toBe('')
  })
})

describe('firstError', () => {
  it('returns the first non-empty message', () => {
    expect(firstError('', 'b', 'c')).toBe('b')
    expect(firstError('', '')).toBe('')
  })
})
