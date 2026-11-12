import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { safeNext } from '@/lib/utils/safeNext'
import { login } from '@/lib/api/auth'
import { getMyProfile } from '@/lib/api/citizens'
import { useAuth } from '@/lib/auth/useAuth'
import ErrorBanner from '@/components/ui/ErrorBanner'
import FieldError from '@/components/ui/FieldError'
import { validatePhone, validateRequired } from '@/lib/utils/validators'
import { apiErrorMessage, getErrorMessage } from '@/lib/utils/errorMessages'
import type { UserRole } from '@/lib/types/enums'
import AuthLayout from '@/components/layout/AuthLayout'

export default function LoginPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  // Where the citizen was heading before sign-in (set by ProtectedRoute); same-site paths only.
  const nextPath = safeNext(searchParams.get('next'))
  const { setAuth } = useAuth()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<{ phone?: string; password?: string }>({})
  const phoneRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    document.title = 'Đăng nhập – Sổ Tiêm Chủng'
  }, [])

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
      if (data.role !== 'CITIZEN') {
        // Security: never reveal that these credentials are valid but belong to an internal account.
        // Show exactly what a wrong password shows (OWASP Authentication Cheat Sheet: generic message).
        // The BE has already issued a token for this attempt; it is simply never stored (see FE_BE_INTEGRATION).
        setError(getErrorMessage(1003))
        return
      }
      // Store the token first so the profile request below is authenticated.
      setAuth(data.token, data.role as UserRole, null)
      let userId: number | null = null
      if (data.role === 'CITIZEN') {
        // JWT has no numeric id (C14) — take it from the profile.
        userId = (await getMyProfile()).userId
        setAuth(data.token, data.role as UserRole, userId)
      }
      if (data.role === 'CITIZEN') navigate(nextPath ?? '/citizen')
      else if (data.role === 'MEDICAL_STAFF') navigate('/staff/queue')
      else navigate('/admin')
    } catch (err: unknown) {
      setError(apiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      {/* Logo */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-600 text-xl font-bold text-white" aria-hidden="true">
          +
        </div>
        <div>
          <p className="text-sm font-bold text-gray-900">Sổ Tiêm Chủng</p>
          <p className="text-sm text-gray-500">Đăng nhập hệ thống</p>
        </div>
      </div>

      {/* Heading */}
      <div className="mt-10">
        <h1 className="text-3xl font-bold text-balance leading-tight text-gray-900">
          Đăng nhập
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Nhập số điện thoại và mật khẩu của bạn.
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="mt-6">
          <ErrorBanner message={error} />
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-6">
        <div>
          <label htmlFor="login-phone" className="mb-2 block text-sm font-semibold text-gray-700">
            Số điện thoại
          </label>
          <div className={`flex min-h-11 items-center gap-3 rounded-lg border px-3.5 ${errors.phone ? 'border-red-700' : 'border-gray-400'} focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-primary-600`}>
            <span className="text-sm font-medium text-gray-500" aria-hidden="true">VN</span>
            <input
              id="login-phone"
              ref={phoneRef}
              aria-invalid={errors.phone ? true : undefined}
              autoComplete="tel"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0912 345 678"
              className="min-h-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-gray-500"
              aria-describedby={errors.phone ? 'login-phone-err' : 'login-phone-hint'}
            />
          </div>
          <FieldError id="login-phone-err" message={errors.phone} />
          {!errors.phone && <p id="login-phone-hint" className="mt-1.5 text-sm text-gray-500">
            Số điện thoại gồm 10–15 chữ số, ví dụ 0912345678.
          </p>}
        </div>

        <div>
          <label htmlFor="login-password" className="mb-2 block text-sm font-semibold text-gray-700">
            Mật khẩu
          </label>
          <input
            id="login-password"
            ref={passwordRef}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? 'login-password-err' : undefined}
            autoComplete="current-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`w-full rounded-lg border px-3.5 py-2 text-sm ${errors.password ? 'border-red-700' : 'border-gray-400'}`}
          />
          <FieldError id="login-password-err" message={errors.password} />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-2 h-12 w-full rounded-lg bg-primary-600 text-base font-semibold text-white transition hover:bg-primary-700 disabled:bg-gray-200 disabled:text-gray-600"
        >
          {loading ? 'Đang đăng nhập…' : 'Tiếp tục'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-gray-500">
        Chưa có tài khoản?{' '}
        <Link to={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : '/register'} className="inline-flex min-h-11 items-center font-semibold text-primary-600 hover:underline">
          Đăng ký
        </Link>
      </p>
    </AuthLayout>
  )
}
