import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { safeNext } from '@/lib/utils/safeNext'
import { register, getProvinces, type ProvinceOption } from '@/lib/api/auth'
import ErrorBanner from '@/components/ui/ErrorBanner'
import FieldError from '@/components/ui/FieldError'
import { apiErrorMessage } from '@/lib/utils/errorMessages'
import {
  todayLocal, validateDateOfBirth, validateEmail, validateIdCard, validatePassword, validatePhone, validateRequired,
} from '@/lib/utils/validators'
import type { Gender } from '@/lib/types/enums'
import AuthLayout from '@/components/layout/AuthLayout'

const GENDERS: { value: Gender; label: string }[] = [
  { value: 'MALE', label: 'Nam' },
  { value: 'FEMALE', label: 'Nữ' },
  { value: 'OTHER', label: 'Khác' },
]

const inputCls = (bad: boolean) =>
  `w-full rounded-lg border px-3.5 py-2 text-sm ${bad ? 'border-red-700' : 'border-gray-400'}`

export default function RegisterPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  // Keep "where the citizen was heading" across register → login.
  const next = safeNext(searchParams.get('next'))
  const loginHref = next ? `/login?next=${encodeURIComponent(next)}` : '/login'
  const [form, setForm] = useState({
    fullName: '', dateOfBirth: '', gender: '' as Gender | '', idCardNumber: '', provinceCode: '',
    phone: '', password: '', email: '',
  })
  const [provinces, setProvinces] = useState<ProvinceOption[]>([])
  const [provincesFailed, setProvincesFailed] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  // Explicit consent: never pre-ticked (Nghị định 13/2023/NĐ-CP, Điều 11: consent must be clear and voluntary).
  const [agreed, setAgreed] = useState(false)
  const refs = useRef<Record<string, HTMLInputElement | HTMLSelectElement | null>>({})

  useEffect(() => {
    document.title = 'Đăng ký – Sổ Tiêm Chủng'
  }, [])

  useEffect(() => {
    getProvinces().then(setProvinces).catch(() => setProvincesFailed(true))
  }, [])

  function onChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const found: Record<string, string> = {
      fullName: validateRequired(form.fullName, 'họ và tên'),
      dateOfBirth: validateDateOfBirth(form.dateOfBirth),
      gender: form.gender ? '' : 'Vui lòng chọn giới tính.',
      idCardNumber: validateIdCard(form.idCardNumber),
      provinceCode: form.provinceCode ? '' : 'Vui lòng chọn tỉnh/thành phố.',
      phone: validatePhone(form.phone),
      password: validatePassword(form.password),
      email: validateEmail(form.email),
      agreed: agreed ? '' : 'Bạn cần đồng ý với điều khoản để tạo tài khoản.',
    }
    const invalidFields = Object.keys(found).filter((k) => found[k])
    setErrors(found)
    if (invalidFields.length > 0) {
      setError('')
      refs.current[invalidFields[0]]?.focus()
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
        dateOfBirth: form.dateOfBirth,
        gender: form.gender as Gender,
        idCardNumber: form.idCardNumber.trim(),
        provinceCode: form.provinceCode,
      })
      navigate(loginHref)
    } catch (err: unknown) {
      setError(apiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const textFields = [
    { name: 'fullName', label: 'Họ và tên', type: 'text', hint: 'Đúng như trên CMND/CCCD.' },
    { name: 'dateOfBirth', label: 'Ngày sinh', type: 'date' },
  ] as const
  const accountFields = [
    { name: 'idCardNumber', label: 'Số CCCD', type: 'text', hint: '12 chữ số.' },
    { name: 'phone', label: 'Số điện thoại', type: 'tel', hint: 'Số điện thoại gồm 10–15 chữ số, ví dụ 0912345678.' },
    { name: 'password', label: 'Mật khẩu', type: 'password', hint: 'Tối thiểu 8 ký tự.' },
    { name: 'email', label: 'Email (tùy chọn)', type: 'email' },
  ] as const

  const describedBy = (name: string, hint?: string) =>
    errors[name] ? `reg-${name}-err` : hint ? `reg-${name}-hint` : undefined

  function renderField(f: { name: keyof typeof form; label: string; type: string; hint?: string }) {
    const { name, label, type, hint } = f
    return (
      <div key={name}>
        <label htmlFor={`reg-${name}`} className="mb-2 block text-sm font-semibold text-gray-700">{label}</label>
        <input
          id={`reg-${name}`}
          name={name}
          type={type}
          lang={type === 'date' ? 'vi' : undefined}
          max={type === 'date' ? todayLocal() : undefined}
          inputMode={name === 'idCardNumber' ? 'numeric' : undefined}
          autoComplete={
            name === 'phone' ? 'tel' : name === 'password' ? 'new-password' : name === 'email' ? 'email'
              : name === 'fullName' ? 'name' : name === 'dateOfBirth' ? 'bday' : 'off'
          }
          value={form[name]}
          onChange={onChange}
          ref={(el) => { refs.current[name] = el }}
          aria-invalid={errors[name] ? true : undefined}
          aria-describedby={describedBy(name, hint)}
          className={inputCls(!!errors[name])}
        />
        <FieldError id={`reg-${name}-err`} message={errors[name]} />
        {!errors[name] && hint && <p id={`reg-${name}-hint`} className="mt-1.5 text-sm text-gray-500">{hint}</p>}
      </div>
    )
  }

  return (
    <AuthLayout variant="form">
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
          Thông tin cá nhân giúp cơ sở y tế xác nhận đúng người khi tiêm và liên hệ khi cần.
        </p>
      </div>

      {error && (
        <div className="mt-6">
          <ErrorBanner message={error} />
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-8 grid gap-x-6 gap-y-6 md:grid-cols-2">
        {textFields.map((f) => renderField(f))}

        <div>
          <label htmlFor="reg-gender" className="mb-2 block text-sm font-semibold text-gray-700">Giới tính</label>
          <select
            id="reg-gender"
            name="gender"
            value={form.gender}
            onChange={onChange}
            ref={(el) => { refs.current.gender = el }}
            aria-invalid={errors.gender ? true : undefined}
            aria-describedby={errors.gender ? 'reg-gender-err' : undefined}
            className={inputCls(!!errors.gender)}
          >
            <option value="">Chọn giới tính…</option>
            {GENDERS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
          <FieldError id="reg-gender-err" message={errors.gender} />
        </div>

        {accountFields.slice(0, 1).map((f) => renderField(f))}

        <div>
          <label htmlFor="reg-provinceCode" className="mb-2 block text-sm font-semibold text-gray-700">Tỉnh/thành phố cư trú</label>
          <select
            id="reg-provinceCode"
            name="provinceCode"
            value={form.provinceCode}
            onChange={onChange}
            ref={(el) => { refs.current.provinceCode = el }}
            aria-invalid={errors.provinceCode ? true : undefined}
            aria-describedby={errors.provinceCode ? 'reg-provinceCode-err' : provincesFailed ? 'reg-provinceCode-hint' : undefined}
            className={inputCls(!!errors.provinceCode)}
          >
            <option value="">Chọn tỉnh/thành phố…</option>
            {provinces.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
          </select>
          <FieldError id="reg-provinceCode-err" message={errors.provinceCode} />
          {provincesFailed && !errors.provinceCode && (
            <p id="reg-provinceCode-hint" className="mt-1.5 text-sm text-gray-500">Không tải được danh sách tỉnh/thành. Tải lại trang để thử lại.</p>
          )}
        </div>

        {accountFields.slice(1).map((f) => renderField(f))}

        <div className="md:col-span-2">
          <label htmlFor="reg-agreed" className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-gray-700">
            <input
              id="reg-agreed"
              type="checkbox"
              checked={agreed}
              onChange={(e) => { setAgreed(e.target.checked); setErrors((er) => ({ ...er, agreed: '' })) }}
              ref={(el) => { refs.current.agreed = el }}
              aria-required="true"
              aria-invalid={errors.agreed ? true : undefined}
              aria-describedby={errors.agreed ? 'reg-agreed-err' : undefined}
              className="mt-0.5 h-5 w-5 shrink-0 rounded border-gray-400 accent-primary-600"
            />
            <span>
              Tôi đồng ý với điều khoản sử dụng và cho phép hệ thống xử lý thông tin cá nhân, thông tin tiêm chủng của tôi để cung cấp dịch vụ.
            </span>
          </label>
          <FieldError id="reg-agreed-err" message={errors.agreed} />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-2 h-12 w-full rounded-lg bg-primary-600 text-base md:col-span-2 md:mx-auto md:max-w-sm font-semibold text-white transition hover:bg-primary-700 disabled:bg-gray-200 disabled:text-gray-600"
        >
          {loading ? 'Đang tạo tài khoản…' : 'Đăng ký'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-gray-500">
        Đã có tài khoản?{' '}
        <Link to={loginHref} className="inline-flex min-h-11 items-center font-semibold text-primary-600 hover:underline">
          Đăng nhập
        </Link>
      </p>
    </AuthLayout>
  )
}
