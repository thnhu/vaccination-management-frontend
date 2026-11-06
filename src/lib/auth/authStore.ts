import { create } from 'zustand'
import type { UserRole } from '../types/enums'

interface AuthState {
  token: string | null
  role: UserRole | null
  userId: number | null
  setAuth: (token: string, role: UserRole, userId: number) => void
  clearAuth: () => void
}

function parseUserId(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.userId ?? payload.sub ?? null
  } catch {
    return null
  }
}

const storedToken = localStorage.getItem('token')
const storedRole = localStorage.getItem('role') as UserRole | null
const storedUserId = storedToken ? parseUserId(storedToken) : null

export const useAuthStore = create<AuthState>((set) => ({
  token: storedToken,
  role: storedRole,
  userId: storedUserId,
  setAuth: (token, role, userId) => {
    localStorage.setItem('token', token)
    localStorage.setItem('role', role)
    set({ token, role, userId })
  },
  clearAuth: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    set({ token: null, role: null, userId: null })
  },
}))
