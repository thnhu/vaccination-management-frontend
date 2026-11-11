import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { login } from '@/lib/api/auth'
import { getMyProfile } from '@/lib/api/citizens'
import { useAuth } from '@/lib/auth/useAuth'
import ErrorBanner from '@/components/ui/ErrorBanner'
import { apiErrorMessage } from '@/lib/utils/errorMessages'
import type { UserRole } from '@/lib/types/enums'

export default function LoginPage() {
  const navigate = useNavigate()
  const { setAuth } = useAuth()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await login({ phone: phone.trim(), password })
      // Store the token first so the profile request below is authenticated.
      setAuth(data.token, data.role as UserRole, null)
      let userId: number | null = null
      if (data.role === 'CITIZEN') {
        // JWT has no numeric id (C14) — take it from the profile.
        userId = (await getMyProfile()).userId
        setAuth(data.token, data.role as UserRole, userId)
      }
      if (data.role === 'CITIZEN') navigate('/citizen')
      else if (data.role === 'MEDICAL_STAFF') navigate('/staff/queue')
      else navigate('/admin')
    } catch (err: unknown) {
      setError(apiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-start justify-center bg-gray-50 px-4 py-6 sm:items-center sm:py-10">
    <div className="flex w-full max-w-md flex-col rounded-2xl border border-gray-200 bg-white px-6 py-8 sm:px-8">
      {/* Logo */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-600 text-xl font-bold text-white">
          +
        </div>
        <div>
          <p className="text-sm font-bold text-gray-900">Sổ Tiêm Chủng</p>
          <p className="text-xs text-gray-500">Cổng công dân</p>
        </div>
      </div>

      {/* Heading */}
      <div className="mt-10">
        <h1 className="text-3xl font-bold leading-tight text-gray-900">
          Đăng nhập
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Dùng số điện thoại và mật khẩu đã đăng ký.
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="mt-6">
          <ErrorBanner message={error} />
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        <div>
          <label htmlFor="login-phone" className="mb-1.5 block text-sm font-semibold text-gray-700">
            Số điện thoại
          </label>
          <div className="flex items-center gap-3 rounded-xl border border-gray-300 px-4 py-3 focus-within:border-primary-600 focus-within:ring-2 focus-within:ring-primary-100">
            <span className="text-sm font-medium text-gray-500">VN</span>
            <input
              id="login-phone"
              autoComplete="tel"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0912 345 678"
              className="flex-1 bg-transparent text-base outline-none placeholder:text-gray-300"
              required
            />
          </div>
          <p className="mt-1.5 text-xs text-gray-500">
            Số điện thoại gồm 10 chữ số, bắt đầu bằng số 0.
          </p>
        </div>

        <div>
          <label htmlFor="login-password" className="mb-1.5 block text-sm font-semibold text-gray-700">
            Mật khẩu
          </label>
          <input
            id="login-password"
            autoComplete="current-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-base outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
            required
          />
        </div>

        {/* Spacer pushes button down */}
        <div className="flex-1" />

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-xl bg-primary-600 py-4 text-base font-semibold text-white transition hover:bg-primary-700 disabled:opacity-60"
        >
          {loading ? 'Đang đăng nhập…' : 'Tiếp tục'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-gray-500">
        Chưa có tài khoản?{' '}
        <Link to="/register" className="font-semibold text-primary-600 hover:underline">
          Đăng ký
        </Link>
      </p>
    </div>
    </div>
  )
}
