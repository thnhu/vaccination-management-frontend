import { beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore } from './authStore'

beforeEach(() => {
  useAuthStore.setState({ token: null, role: null, userId: null })
})

describe('authStore', () => {
  it('setAuth persists token, role and userId (C14: the id comes from /citizens/me, not the JWT)', () => {
    useAuthStore.getState().setAuth('tok', 'CITIZEN', 12)
    expect(localStorage.getItem('token')).toBe('tok')
    expect(localStorage.getItem('role')).toBe('CITIZEN')
    expect(localStorage.getItem('userId')).toBe('12')
    expect(useAuthStore.getState().userId).toBe(12)
  })

  it('a null userId (staff/admin) removes any stale stored id', () => {
    localStorage.setItem('userId', '99')
    useAuthStore.getState().setAuth('tok', 'MEDICAL_STAFF', null)
    expect(localStorage.getItem('userId')).toBeNull()
    expect(useAuthStore.getState().userId).toBeNull()
  })

  it('clearAuth wipes state and storage', () => {
    useAuthStore.getState().setAuth('tok', 'CITIZEN', 12)
    useAuthStore.getState().clearAuth()
    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('userId')).toBeNull()
    expect(useAuthStore.getState()).toMatchObject({ token: null, role: null, userId: null })
  })
})
