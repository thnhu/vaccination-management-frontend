import { describe, expect, it } from 'vitest'
import { formatAgeRange, formatPriceRange, formatVnd } from './catalogFormat'

// Intl may use a non-breaking space or "." as the group separator; normalise for stable assertions.
const norm = (s: string | null) => s?.replace(/\s/g, ' ') ?? null

describe('formatPriceRange', () => {
  it('shows a single price when min = max', () => {
    expect(norm(formatPriceRange(1750000, 1750000))).toBe('1.750.000 đ')
  })
  it('shows a range otherwise', () => {
    expect(norm(formatPriceRange(145000, 155000))).toBe('145.000 – 155.000 đ')
  })
  it('is null without a price', () => {
    expect(formatPriceRange(null, null)).toBeNull()
    expect(formatPriceRange(undefined, undefined)).toBeNull()
  })
  it('formats VND', () => {
    expect(norm(formatVnd(250000))).toBe('250.000 đ')
  })
})

describe('formatAgeRange', () => {
  it('handles the common shapes', () => {
    expect(formatAgeRange(2, 611)).toBe('Từ 2 tháng tuổi đến 50 tuổi')
    expect(formatAgeRange(144, null)).toBe('Từ 12 tuổi trở lên')
    expect(formatAgeRange(0, null)).toBe('Mọi lứa tuổi, từ sơ sinh')
    expect(formatAgeRange(6, 18)).toBe('Từ 6 tháng tuổi đến 18 tháng tuổi')
    expect(formatAgeRange(null, null)).toBeNull()
  })
})
