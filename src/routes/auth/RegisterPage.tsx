import { useEffect, useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { register } from '@/lib/api/auth'
import ErrorBanner from '@/components/ui/ErrorBanner'
import FieldError from '@/components/ui/FieldError'
import { apiErrorMessage } from '@/lib/utils/errorMessages'
import { validateEmail, validatePassword, validatePhone, validateRequired } from '@/lib/utils/validators'
import AuthLayout from '@/components/layout/AuthLayout'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ phone: '', password: '', fullName: '', email: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({})

  useEffect(() => {
    document.title = 'Đăng ký – Sổ Tiêm Chủng'
  }, [])

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const found: Record<string, string> = {
      fullName: validateRequired(form.fullName, 'họ và tên'),
      phone: validatePhone(form.phone),
      password: validatePassword(form.password),
      email: validateEmail(form.email),
    }
    const invalidFields = Object.keys(found).filter((k) => found[k])
    setErrors(found)
    if (invalidFields.length > 0) {
      setError('')
      inputRefs.current[invalidFields[0]]?.focus()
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
  const hints: Record<string, string> = {
    phone: 'Số điện thoại gồm 10–15 chữ số, ví dụ 0912345678.',
    password: 'Tối thiểu 8 ký tự.',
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
          <p className="text-sm text-gray-500">Đăng ký tài khoản</p>
        </div>
      </div>

      <div className="mt-10">
        <h1 className="text-3xl font-bold text-balance text-gray-900">Tạo tài khoản</h1>
        <p className="mt-2 text-sm text-gray-500">
          Dùng số điện thoại để đăng ký.
        </p>
      </div>

      {error && (
        <div className="mt-6">
          <ErrorBanner message={error} />
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-6">
        {fields.map(({ name, label, type }) => (
          <div key={name}>
            <label htmlFor={`reg-${name}`} className="mb-2 block text-sm font-semibold text-gray-700">
              {label}
            </label>
            <input
              id={`reg-${name}`}
              autoComplete={name === 'phone' ? 'tel' : name === 'password' ? 'new-password' : name === 'email' ? 'email' : 'name'}
              name={name}
              type={type}
              value={form[name]}
              onChange={onChange}
              ref={(el) => { inputRefs.current[name] = el }}
              aria-invalid={errors[name] ? true : undefined}
              aria-describedby={errors[name] ? `reg-${name}-err` : hints[name] ? `reg-${name}-hint` : undefined}
              className={`w-full rounded-lg border px-3.5 py-2 text-sm ${errors[name] ? 'border-red-700' : 'border-gray-400'}`}
            />
            <FieldError id={`reg-${name}-err`} message={errors[name]} />
            {!errors[name] && hints[name] && (
              <p id={`reg-${name}-hint`} className="mt-1.5 text-sm text-gray-500">
                {hints[name]}
              </p>
            )}
          </div>
        ))}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 h-12 w-full rounded-lg bg-primary-600 text-base font-semibold text-white transition hover:bg-primary-700 disabled:bg-gray-200 disabled:text-gray-600"
        >
          {loading ? 'Đang tạo tài khoản…' : 'Đăng ký'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-gray-500">
        Đã có tài khoản?{' '}
        <Link to="/login" className="inline-flex min-h-11 items-center font-semibold text-primary-600 hover:underline">
          Đăng nhập
        </Link>
      </p>
    </AuthLayout>
  )
}
