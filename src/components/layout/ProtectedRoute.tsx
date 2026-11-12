import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/lib/auth/useAuth'
import type { UserRole } from '@/lib/types/enums'
import { loginUrlWithNext } from '@/lib/utils/safeNext'

interface Props {
  allowedRoles: UserRole[]
  children?: React.ReactNode
}

export default function ProtectedRoute({ allowedRoles, children }: Props) {
  const { isAuthenticated, role } = useAuth()
  const { pathname, search } = useLocation()

  // Staff/admin areas have their own sign-in screen. Citizens come back to where they were heading
  // (e.g. "Đặt lịch" on the public home → login → booking page).
  if (!isAuthenticated) {
    const internal = pathname.startsWith('/staff') || pathname.startsWith('/admin')
    return <Navigate to={internal ? '/internal/login' : loginUrlWithNext(pathname, search)} replace />
  }
  if (role && !allowedRoles.includes(role)) return <Navigate to="/unauthorized" replace />

  return children ? <>{children}</> : <Outlet />
}
