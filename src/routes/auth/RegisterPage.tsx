import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { register } from '@/lib/api/auth'
import ErrorBanner from '@/components/ui/ErrorBanner'
import { apiErrorMessage } from '@/lib/utils/errorMessages'
import { firstError, validateEmail, validatePassword, validatePhone, validateRequired } from '@/lib/utils/validators'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ phone: '', password: '', fullName: '', email: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const invalid = firstError(
      validateRequired(form.fullName, 'họ và tên'),
      validatePhone(form.phone),
      validatePassword(form.password),
      validateEmail(form.email),
    )
    if (invalid) {
      setError(invalid)
      return
    }
    setError('')
    setLoading(true)
    try {
      await register({
        phone: form.phone.trim(),
        password: form.password,
        fullName: form.fullName.trim(),
        email: form.email || undefined,
      })
      navigate('/login')
    } catch (err: unknown) {
      setError(apiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const fields = [
    { name: 'fullName',  label: 'Họ và tên',          type: 'text',     required: true },
    { name: 'phone',     label: 'Số điện thoại',       type: 'tel',      required: true },
    { name: 'password',  label: 'Mật khẩu',            type: 'password', required: true },
    { name: 'email',     label: 'Email (tùy chọn)',    type: 'email',    required: false },
  ] as const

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

      <div className="mt-10">
        <h1 className="text-3xl font-bold text-gray-900">Tạo tài khoản</h1>
        <p className="mt-2 text-sm text-gray-500">
          Dùng số điện thoại để đăng ký.
        </p>
      </div>

      {error && (
        <div className="mt-6">
          <ErrorBanner message={error} />
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        {fields.map(({ name, label, type, required }) => (
          <div key={name}>
            <label htmlFor={`reg-${name}`} className="mb-1.5 block text-sm font-semibold text-gray-700">
              {label}
            </label>
            <input
              id={`reg-${name}`}
              autoComplete={name === 'phone' ? 'tel' : name === 'password' ? 'new-password' : name === 'email' ? 'email' : 'name'}
              name={name}
              type={type}
              value={form[name]}
              onChange={onChange}
              required={required}
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-base outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
            />
          </div>
        ))}

        <button
          type="submit"
          disabled={loading}
          className="mt-4 w-full rounded-xl bg-primary-600 py-4 text-base font-semibold text-white transition hover:bg-primary-700 disabled:opacity-60"
        >
          {loading ? 'Đang tạo tài khoản…' : 'Đăng ký'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-gray-500">
        Đã có tài khoản?{' '}
        <Link to="/login" className="font-semibold text-primary-600 hover:underline">
          Đăng nhập
        </Link>
      </p>
    </div>
    </div>
  )
}
