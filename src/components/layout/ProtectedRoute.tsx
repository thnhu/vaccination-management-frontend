import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/lib/auth/useAuth'
import type { UserRole } from '@/lib/types/enums'

interface Props {
  allowedRoles: UserRole[]
  children?: React.ReactNode
}

export default function ProtectedRoute({ allowedRoles, children }: Props) {
  const { isAuthenticated, role } = useAuth()

  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (role && !allowedRoles.includes(role)) return <Navigate to="/unauthorized" replace />

  return children ? <>{children}</> : <Outlet />
}
