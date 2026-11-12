import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/lib/auth/useAuth'
import type { UserRole } from '@/lib/types/enums'

interface Props {
  allowedRoles: UserRole[]
  children?: React.ReactNode
}

export default function ProtectedRoute({ allowedRoles, children }: Props) {
  const { isAuthenticated, role } = useAuth()
  const { pathname } = useLocation()

  // Staff/admin areas have their own sign-in screen.
  if (!isAuthenticated) {
    const internal = pathname.startsWith('/staff') || pathname.startsWith('/admin')
    return <Navigate to={internal ? '/internal/login' : '/login'} replace />
  }
  if (role && !allowedRoles.includes(role)) return <Navigate to="/unauthorized" replace />

  return children ? <>{children}</> : <Outlet />
}
