import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { LockKeyhole, ShieldCheck } from 'lucide-react'
import { login } from '@/lib/api/auth'
import { useAuth } from '@/lib/auth/useAuth'
import ErrorBanner from '@/components/ui/ErrorBanner'
import FieldError from '@/components/ui/FieldError'
import { validatePhone, validateRequired } from '@/lib/utils/validators'
import { apiErrorMessage } from '@/lib/utils/errorMessages'
import type { UserRole } from '@/lib/types/enums'

const input = 'mt-1.5 min-h-11 w-full rounded-md border bg-white px-3 text-base'

/**
 * Sign-in for internal users (medical staff, facility admins) — deliberately a different screen from the
 * citizen login: no illustration, no sign-up, work-tool tone (DESIGN.md §10). Citizens are turned away here.
 */
export default function InternalLoginPage() {
  const navigate = useNavigate()
  const { setAuth, clearAuth, isAuthenticated, role } = useAuth()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<{ phone?: string; password?: string }>({})
  const phoneRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    document.title = 'Đăng nhập nội bộ – Sổ Tiêm Chủng'
  }, [])

  // Already signed in as internal user: go straight to the work area.
  if (isAuthenticated && role === 'MEDICAL_STAFF') return <Navigate to="/staff/queue" replace />
  if (isAuthenticated && role === 'FACILITY_ADMIN') return <Navigate to="/admin" replace />

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const next = {
      phone: validatePhone(phone) || undefined,
      password: validateRequired(password, 'mật khẩu') || undefined,
    }
    setErrors(next)
    if (next.phone || next.password) {
      setError('')
      ;(next.phone ? phoneRef : passwordRef).current?.focus()
      return
    }
    setError('')
    setLoading(true)
    try {
      const data = await login({ phone: phone.trim(), password })
      if (data.role === 'CITIZEN') {
        clearAuth()
        setError('Đây là cổng đăng nhập nội bộ. Tài khoản công dân vui lòng đăng nhập ở trang dành cho công dân.')
        return
      }
      setAuth(data.token, data.role as UserRole, null)
      navigate(data.role === 'MEDICAL_STAFF' ? '/staff/queue' : '/admin', { replace: true })
    } catch (err: unknown) {
      setError(apiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-primary-700">
      <header className="flex items-center gap-3 px-6 py-4 text-white">
        <ShieldCheck size={24} strokeWidth={1.75} aria-hidden="true" />
        <span className="text-base font-semibold">Sổ Tiêm Chủng · Cổng nội bộ</span>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-sm rounded-lg border border-primary-600 bg-white p-8">
          <div className="flex items-center gap-2 text-gray-700">
            <LockKeyhole size={18} strokeWidth={1.75} aria-hidden="true" />
            <p className="text-sm font-medium">Dành cho nhân viên y tế và quản trị viên</p>
          </div>
          <h1 className="mt-3 text-2xl font-bold text-gray-900">Đăng nhập hệ thống quản lý</h1>

          {error && (
            <div className="mt-5">
              <ErrorBanner message={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label htmlFor="int-phone" className="block text-sm font-semibold text-gray-700">Số điện thoại công tác</label>
              <input
                id="int-phone"
                ref={phoneRef}
                type="tel"
                autoComplete="username"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                aria-invalid={errors.phone ? true : undefined}
                aria-describedby={errors.phone ? 'int-phone-err' : undefined}
                className={`${input} ${errors.phone ? 'border-red-700' : 'border-gray-400'}`}
              />
              <FieldError id="int-phone-err" message={errors.phone} />
            </div>
            <div>
              <label htmlFor="int-password" className="block text-sm font-semibold text-gray-700">Mật khẩu</label>
              <input
                id="int-password"
                ref={passwordRef}
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={errors.password ? 'int-password-err' : undefined}
                className={`${input} ${errors.password ? 'border-red-700' : 'border-gray-400'}`}
              />
              <FieldError id="int-password-err" message={errors.password} />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-md bg-primary-600 text-base font-semibold text-white hover:bg-primary-700 disabled:bg-gray-200 disabled:text-gray-600"
            >
              {loading ? 'Đang đăng nhập…' : 'Đăng nhập'}
            </button>
          </form>

          <p className="mt-6 border-t border-gray-200 pt-4 text-sm text-gray-700">
            Tài khoản nội bộ do quản trị hệ thống cấp. Quên mật khẩu hoặc cần cấp quyền, liên hệ quản trị hệ thống của cơ sở.
          </p>
        </div>
      </main>

      <footer className="px-6 pb-6 text-center text-sm text-primary-100">
        Bạn là công dân?{' '}
        <Link to="/login" className="font-semibold text-white underline">Đăng nhập tại trang công dân</Link>
      </footer>
    </div>
  )
}
