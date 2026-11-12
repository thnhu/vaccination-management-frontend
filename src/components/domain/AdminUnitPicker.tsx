import { useEffect, useState } from 'react'
import { getProvinces, type ProvinceOption } from '@/lib/api/auth'

interface Props {
  provinceCode: string
  wardCode: string
  provinceName?: string | null
  wardName?: string | null
  onChange: (next: { provinceCode: string; wardCode: string }) => void
}

const inputClass = 'mt-1.5 min-h-11 w-full rounded-lg border border-gray-400 bg-white px-4 text-base'

/**
 * Province = a real dropdown (GET /administrative-units/provinces). Ward = still a code field: the BE has no
 * "list wards of a province" endpoint yet (BE gap), so a cascading select is not possible. If the province list
 * fails to load, the province falls back to a code field too. Changing the province clears the ward (a ward
 * from another province would be rejected by the BE with code 3004).
 */
export default function AdminUnitPicker({ provinceCode, wardCode, provinceName, wardName, onChange }: Props) {
  const [provinces, setProvinces] = useState<ProvinceOption[] | null>(null)
  const [failed, setFailed] = useState(false)
  const current = [wardName, provinceName].filter(Boolean).join(', ')

  useEffect(() => {
    getProvinces().then(setProvinces).catch(() => setFailed(true))
  }, [])

  return (
    <fieldset>
      <legend className="text-base font-medium text-gray-900">Khu vực cư trú</legend>
      {current && <p className="mt-0.5 text-base text-gray-700">Hiện tại: <span className="font-semibold text-gray-900">{current}</span></p>}

      <div className="mt-3 grid grid-cols-1 gap-4">
        <div>
          <label htmlFor="admin-unit-province" className="block text-base font-medium text-gray-900">Tỉnh/thành phố</label>
          {provinces && !failed ? (
            <select
              id="admin-unit-province"
              value={provinceCode}
              onChange={(e) => onChange({ provinceCode: e.target.value, wardCode: '' })}
              className={inputClass}
            >
              <option value="">Chọn tỉnh/thành phố…</option>
              {provinces.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
            </select>
          ) : (
            <input
              id="admin-unit-province"
              value={provinceCode}
              onChange={(e) => onChange({ provinceCode: e.target.value, wardCode: '' })}
              aria-describedby="admin-unit-province-hint"
              autoComplete="off"
              className={inputClass}
            />
          )}
          {(failed || (!provinces && !failed)) && (
            <p id="admin-unit-province-hint" className="mt-1.5 text-sm text-gray-500">
              {failed ? 'Không tải được danh sách tỉnh/thành, hãy nhập mã tỉnh/thành (ví dụ 01).' : 'Đang tải danh sách tỉnh/thành…'}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="admin-unit-ward" className="block text-base font-medium text-gray-900">
            Mã phường/xã <span className="font-normal text-gray-700">(tùy chọn)</span>
          </label>
          <p id="admin-unit-ward-hint" className="mt-0.5 text-sm text-gray-500">
            Nhập mã theo danh mục hành chính, ví dụ 01001. Đổi tỉnh/thành sẽ xóa mã phường/xã đang nhập.
          </p>
          <input
            id="admin-unit-ward"
            value={wardCode}
            onChange={(e) => onChange({ provinceCode, wardCode: e.target.value })}
            aria-describedby="admin-unit-ward-hint"
            autoComplete="off"
            className={inputClass}
          />
        </div>
      </div>
    </fieldset>
  )
}
