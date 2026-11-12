import { useEffect, useRef, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { getMyProfile, updateMyProfile, type CitizenProfileResponse } from '@/lib/api/citizens'
import type { Gender } from '@/lib/types/enums'
import { formatDateVN } from '@/lib/utils/dateUtils'
import { apiErrorMessage } from '@/lib/utils/errorMessages'
import AdminUnitPicker from '@/components/domain/AdminUnitPicker'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'

const GENDER_LABEL: Record<Gender, string> = { MALE: 'Nam', FEMALE: 'Nữ', OTHER: 'Khác' }

export default function MyProfile() {
  const [profile, setProfile] = useState<CitizenProfileResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [gender, setGender] = useState<Gender>('OTHER')
  const [address, setAddress] = useState('')
  const [provinceCode, setProvinceCode] = useState('')
  const [wardCode, setWardCode] = useState('')

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saved, setSaved] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const errorRef = useRef<HTMLDivElement>(null)
  const savedRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    document.title = 'Hồ sơ cá nhân – Sổ Tiêm Chủng'
  }, [])

  // Move focus to a save error so keyboard / screen-reader users notice it.
  useEffect(() => {
    if (saveError) errorRef.current?.focus()
  }, [saveError])

  // Success message may sit below the fold on mobile: bring it into view.
  useEffect(() => {
    if (saved) savedRef.current?.scrollIntoView({ block: 'nearest' })
  }, [saved])

  useEffect(() => {
    setLoading(true)
    setLoadError('')
    getMyProfile()
      .then((p) => {
        setProfile(p)
        setGender(p.gender)
        setAddress(p.address ?? '')
        setProvinceCode(p.provinceCode ?? '')
        setWardCode(p.wardCode ?? '')
      })
      .catch(() => setLoadError('Không tải được hồ sơ. Kiểm tra kết nối mạng rồi thử lại.'))
      .finally(() => setLoading(false))
  }, [reloadKey])

  async function handleSave() {
    setSaving(true)
    setSaveError('')
    setSaved(false)
    try {
      const updated = await updateMyProfile({
        gender,
        address: address || undefined,
        provinceCode: provinceCode || undefined,
        wardCode: wardCode || undefined,
      })
      setProfile(updated)
      setSaved(true)
    } catch (err: unknown) {
      setSaveError(apiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-md">
        <LoadingState label="Đang tải hồ sơ…" rows={3} />
      </div>
    )
  }

  if (loadError || !profile) {
    return (
      <div className="max-w-md">
        <ErrorBanner
          message={loadError || 'Không tìm thấy hồ sơ.'}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      </div>
    )
  }

  const inputClass = 'mt-1.5 min-h-11 w-full rounded-lg border border-gray-400 bg-white px-4 text-base'
  const identity: [string, string][] = [
    ['Họ và tên', profile.fullName],
    ['Số điện thoại', profile.phone],
    ['Email', profile.email ?? 'Chưa có'],
    ['CMND/CCCD', profile.idCardNumber ?? 'Chưa có'],
    ['Ngày sinh', formatDateVN(profile.dateOfBirth)],
  ]

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">Hồ sơ cá nhân</h1>
      <p className="mt-1 text-base text-gray-500">Xem thông tin của bạn và cập nhật giới tính, địa chỉ.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2 lg:items-start">
        {/* Read-only identity (from users table, not editable here) */}
        <section aria-labelledby="profile-identity" className="rounded-xl border border-gray-200 bg-white p-4 lg:p-6">
          <h2 id="profile-identity" className="text-lg font-semibold text-gray-900">Thông tin định danh</h2>
          <p className="mt-0.5 text-sm text-gray-500">Các thông tin này không thể tự thay đổi tại đây.</p>
          <dl className="mt-3 divide-y divide-gray-200">
            {identity.map(([label, value]) => (
              <div key={label} className="flex flex-col gap-0.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                <dt className="shrink-0 text-sm text-gray-500">{label}</dt>
                <dd className={`break-words text-base sm:text-right ${value === 'Chưa có' ? 'text-gray-500' : 'font-semibold text-gray-900'}`}>{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Editable fields */}
        <form
          onSubmit={(e) => { e.preventDefault(); void handleSave() }}
          aria-labelledby="profile-edit"
          className="rounded-xl border border-gray-200 bg-white p-4 lg:p-6"
        >
          <h2 id="profile-edit" className="text-lg font-semibold text-gray-900">Thông tin có thể cập nhật</h2>

          <div className="mt-4 space-y-6">
            <div>
              <label htmlFor="profile-gender" className="block text-base font-medium text-gray-900">Giới tính</label>
              <select
                id="profile-gender"
                value={gender}
                onChange={(e) => { setGender(e.target.value as Gender); setSaved(false) }}
                className={inputClass}
              >
                {(Object.keys(GENDER_LABEL) as Gender[]).map((g) => (
                  <option key={g} value={g}>{GENDER_LABEL[g]}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="profile-address" className="block text-base font-medium text-gray-900">Địa chỉ</label>
              <input
                id="profile-address"
                value={address}
                onChange={(e) => { setAddress(e.target.value); setSaved(false) }}
                autoComplete="street-address"
                className={inputClass}
              />
            </div>

            <AdminUnitPicker
              provinceCode={provinceCode}
              wardCode={wardCode}
              provinceName={profile.provinceName}
              wardName={profile.wardName}
              onChange={({ provinceCode, wardCode }) => { setProvinceCode(provinceCode); setWardCode(wardCode); setSaved(false) }}
            />
          </div>

          {saveError && (
            <div ref={errorRef} tabIndex={-1} aria-label="Lỗi khi lưu hồ sơ" className="mt-5 focus:outline-none">
              <ErrorBanner message={saveError} />
            </div>
          )}
          {/* Live region always mounted so screen readers announce the text when it appears. */}
          <p
            ref={savedRef}
            tabIndex={-1}
            role="status"
            className={saved ? 'mt-5 flex items-center gap-2 rounded-xl border border-success-line bg-success-soft px-4 py-3 text-base font-medium text-success focus:outline-none' : 'sr-only'}
          >
            {saved && (
              <>
                <CheckCircle2 size={20} strokeWidth={1.75} aria-hidden="true" />
                Đã cập nhật hồ sơ.
              </>
            )}
          </p>

          <div className="mt-6 flex border-t border-gray-200 pt-5 sm:justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-primary-600 px-6 text-base font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500 sm:w-auto"
            >
              {saving ? 'Đang lưu…' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
