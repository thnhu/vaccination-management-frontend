import { describe, expect, it } from 'vitest'
import { foldVi, matchesQuery } from './text'

describe('foldVi', () => {
  it('strips diacritics and đ', () => {
    expect(foldVi('Viêm gan B')).toBe('viem gan b')
    expect(foldVi('Đậu mùa')).toBe('dau mua')
  })
})

describe('matchesQuery', () => {
  const fields = ['Engerix-B', 'Viêm gan B']

  it('matches without diacritics, case-insensitive', () => {
    expect(matchesQuery('viem gan', fields)).toBe(true)
    expect(matchesQuery('ENGERIX', fields)).toBe(true)
  })

  it('needs every word to match somewhere', () => {
    expect(matchesQuery('engerix gan', fields)).toBe(true)
    expect(matchesQuery('engerix cúm', fields)).toBe(false)
  })

  it('treats an empty query as a match', () => {
    expect(matchesQuery('   ', fields)).toBe(true)
  })
})
