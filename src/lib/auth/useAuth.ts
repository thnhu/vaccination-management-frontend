import { useAuthStore } from './authStore'

export function useAuth() {
  const { token, role, userId, setAuth, clearAuth } = useAuthStore()
  return {
    token,
    role,
    userId,
    isAuthenticated: !!token,
    isCitizen: role === 'CITIZEN',
    isStaff: role === 'MEDICAL_STAFF',
    isAdmin: role === 'FACILITY_ADMIN',
    setAuth,
    clearAuth,
  }
}
