import { useEffect, useState } from 'react'
import { getMyProfile, updateMyProfile, type CitizenProfileResponse } from '@/lib/api/citizens'
import type { Gender } from '@/lib/types/enums'
import { formatDateVN } from '@/lib/utils/dateUtils'
import { getErrorMessage } from '@/lib/utils/errorMessages'
import AdminUnitPicker from '@/components/domain/AdminUnitPicker'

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

  useEffect(() => {
    getMyProfile()
      .then((p) => {
        setProfile(p)
        setGender(p.gender)
        setAddress(p.address ?? '')
        setProvinceCode(p.provinceCode ?? '')
        setWardCode(p.wardCode ?? '')
      })
      .catch(() => setLoadError('Không thể tải hồ sơ. Vui lòng thử lại.'))
      .finally(() => setLoading(false))
  }, [])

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
      const code = (err as { response?: { data?: { code?: number } } })?.response?.data?.code ?? 9999
      setSaveError(getErrorMessage(code))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-lg space-y-4">
        {[1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-gray-100" />)}
      </div>
    )
  }

  if (loadError || !profile) {
    return (
      <div className="max-w-lg rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
        {loadError || 'Không tìm thấy hồ sơ.'}
      </div>
    )
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold text-gray-900">Hồ sơ cá nhân</h1>
      <p className="mt-1 text-sm text-gray-500">Xem và cập nhật thông tin theo Nghị định 13.</p>

      {/* Read-only identity (from users table, not editable here) */}
      <div className="mt-5 rounded-xl border border-gray-200 bg-white divide-y divide-gray-100">
        {(
          [
            ['Họ và tên', profile.fullName],
            ['Số điện thoại', profile.phone],
            ['Email', profile.email ?? '—'],
            ['CMND/CCCD', profile.idCardNumber ?? '—'],
            ['Ngày sinh', formatDateVN(profile.dateOfBirth)],
          ] as [string, string][]
        ).map(([label, value]) => (
          <div key={label} className="flex justify-between px-5 py-3 text-sm">
            <span className="text-gray-500">{label}</span>
            <span className="font-medium text-gray-900">{value}</span>
          </div>
        ))}
      </div>

      {/* Editable fields */}
      <div className="mt-5 space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-gray-700">Giới tính</label>
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value as Gender)}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
          >
            {(Object.keys(GENDER_LABEL) as Gender[]).map((g) => (
              <option key={g} value={g}>{GENDER_LABEL[g]}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-gray-700">Địa chỉ</label>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
          />
        </div>

        <AdminUnitPicker
          provinceCode={provinceCode}
          wardCode={wardCode}
          provinceName={profile.provinceName}
          wardName={profile.wardName}
          onChange={({ provinceCode, wardCode }) => { setProvinceCode(provinceCode); setWardCode(wardCode) }}
        />
      </div>

      {saveError && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{saveError}</div>
      )}
      {saved && (
        <div className="mt-4 rounded-xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-700">
          Đã cập nhật hồ sơ.
        </div>
      )}

      <button
        onClick={handleSave}
        disabled={saving}
        className="mt-5 w-full rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-40"
      >
        {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
      </button>
    </div>
  )
}
