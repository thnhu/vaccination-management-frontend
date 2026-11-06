import { describe, expect, it } from 'vitest'
import { apiErrorMessage, getApiErrorCode, getErrorMessage, isEndpointMissing } from './errorMessages'

const httpError = (status: number, data?: unknown) => ({ response: { status, data } })

describe('getErrorMessage', () => {
  it('maps known BE codes to Vietnamese', () => {
    expect(getErrorMessage(1003)).toBe('Số điện thoại hoặc mật khẩu không đúng.')
    expect(getErrorMessage(4003)).toContain('lịch hẹn')
  })
  it('falls back for unknown codes', () => {
    expect(getErrorMessage(123456)).toBe('Đã xảy ra lỗi. Vui lòng thử lại.')
    expect(getErrorMessage(123456, 'tùy chỉnh')).toBe('tùy chỉnh')
  })
})

describe('getApiErrorCode', () => {
  it('reads code from the {code,message} body (Spring Security shape)', () => {
    expect(getApiErrorCode(httpError(403, { code: 1006, message: 'Access denied' }))).toBe(1006)
  })
  it('is undefined when there is no numeric code', () => {
    expect(getApiErrorCode(httpError(500, {}))).toBeUndefined()
    expect(getApiErrorCode(httpError(500, { code: '1006' }))).toBeUndefined()
    expect(getApiErrorCode(new Error('x'))).toBeUndefined()
    expect(getApiErrorCode(null)).toBeUndefined()
  })
})

describe('apiErrorMessage', () => {
  it('uses the BE code when present', () => {
    expect(apiErrorMessage(httpError(401, { code: 1003 }))).toBe('Số điện thoại hoặc mật khẩu không đúng.')
  })
  it('falls back to the system error (9999) when the body has no code', () => {
    expect(apiErrorMessage(httpError(500))).toBe('Lỗi hệ thống. Vui lòng thử lại sau.')
  })
  it('reports a network problem when there is no response', () => {
    expect(apiErrorMessage(new Error('Network Error'))).toContain('Không kết nối được máy chủ')
  })
})

describe('isEndpointMissing (BE returns 500 for unknown paths - C12)', () => {
  it('true for 404, 405 and 500', () => {
    for (const s of [404, 405, 500]) expect(isEndpointMissing(httpError(s))).toBe(true)
  })
  it('false for auth, validation and network errors', () => {
    for (const s of [400, 401, 403, 409]) expect(isEndpointMissing(httpError(s))).toBe(false)
    expect(isEndpointMissing(new Error('Network Error'))).toBe(false)
  })
})
