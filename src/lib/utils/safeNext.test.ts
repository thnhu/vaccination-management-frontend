import { describe, expect, it } from 'vitest'
import { loginUrlWithNext, safeNext } from './safeNext'

describe('safeNext', () => {
  it('keeps same-site paths', () => {
    expect(safeNext('/citizen/book?vaccineId=2')).toBe('/citizen/book?vaccineId=2')
  })

  it('rejects empty, absolute and protocol-relative targets', () => {
    expect(safeNext(null)).toBeNull()
    expect(safeNext('')).toBeNull()
    expect(safeNext('https://evil.example')).toBeNull()
    expect(safeNext('//evil.example')).toBeNull()
    expect(safeNext('/\\evil.example')).toBeNull()
  })
})

describe('loginUrlWithNext', () => {
  it('encodes path and query', () => {
    expect(loginUrlWithNext('/citizen/book', '?vaccineId=2')).toBe('/login?next=%2Fcitizen%2Fbook%3FvaccineId%3D2')
  })
})
