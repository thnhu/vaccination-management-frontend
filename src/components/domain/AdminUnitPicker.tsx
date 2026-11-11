interface Props {
  provinceCode: string
  wardCode: string
  provinceName?: string | null
  wardName?: string | null
  onChange: (next: { provinceCode: string; wardCode: string }) => void
}

const inputClass = 'mt-1.5 min-h-11 w-full rounded-lg border border-gray-400 bg-white px-4 text-base'

/**
 * No administrative-unit lookup endpoint exists in api-contract.md yet (province/ward
 * are only ever returned embedded in Citizen/Facility responses, never listed standalone),
 * so this is plain code entry rather than a cascading fetched dropdown. Swap for a real
 * cascading select once `GET /administrative-units` (or similar) is added to the backend.
 */
export default function AdminUnitPicker({ provinceCode, wardCode, provinceName, wardName, onChange }: Props) {
  const current = [wardName, provinceName].filter(Boolean).join(', ')
  return (
    <fieldset>
      <legend className="text-base font-medium text-gray-900">Khu vực cư trú</legend>
      {current && (
        <p className="mt-0.5 text-base font-medium text-gray-900">Hiện tại: {current}</p>
      )}
      <p id="admin-unit-hint" className="mt-0.5 text-sm text-gray-500">
        Nhập mã tỉnh/thành và mã phường/xã theo danh mục hành chính. Ví dụ: mã tỉnh 01, mã phường 00001.
      </p>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="admin-unit-province" className="block text-base font-medium text-gray-900">
            Mã tỉnh/thành
          </label>
          <input
            id="admin-unit-province"
            value={provinceCode}
            onChange={(e) => onChange({ provinceCode: e.target.value, wardCode })}
            aria-describedby="admin-unit-hint"
            autoComplete="off"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="admin-unit-ward" className="block text-base font-medium text-gray-900">
            Mã phường/xã
          </label>
          <input
            id="admin-unit-ward"
            value={wardCode}
            onChange={(e) => onChange({ provinceCode, wardCode: e.target.value })}
            aria-describedby="admin-unit-hint"
            autoComplete="off"
            className={inputClass}
          />
        </div>
      </div>
    </fieldset>
  )
}
