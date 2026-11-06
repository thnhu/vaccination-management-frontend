import { create } from 'zustand'
import type { UserRole } from '../types/enums'

interface AuthState {
  token: string | null
  role: UserRole | null
  userId: number | null
  setAuth: (token: string, role: UserRole, userId: number | null) => void
  clearAuth: () => void
}

// The BE JWT carries only `sub` (= phone number) and `role` — NOT the numeric user id — and the login response
// has no user id either. The citizen id (needed for /citizens/{id}/vaccination-records) comes from GET /citizens/me
// at login time and is persisted here. See FE_BE_INTEGRATION.md (C14).
function readStoredUserId(): number | null {
  const raw = localStorage.getItem('userId')
  return raw && Number.isFinite(Number(raw)) ? Number(raw) : null
}

const storedToken = localStorage.getItem('token')
const storedRole = localStorage.getItem('role') as UserRole | null
const storedUserId = storedToken ? readStoredUserId() : null

export const useAuthStore = create<AuthState>((set) => ({
  token: storedToken,
  role: storedRole,
  userId: storedUserId,
  setAuth: (token, role, userId) => {
    localStorage.setItem('token', token)
    localStorage.setItem('role', role)
    if (userId != null) localStorage.setItem('userId', String(userId))
    else localStorage.removeItem('userId')
    set({ token, role, userId })
  },
  clearAuth: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    localStorage.removeItem('userId')
    set({ token: null, role: null, userId: null })
  },
}))
