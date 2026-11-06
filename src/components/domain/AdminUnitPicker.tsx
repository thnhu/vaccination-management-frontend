interface Props {
  provinceCode: string
  wardCode: string
  provinceName?: string | null
  wardName?: string | null
  onChange: (next: { provinceCode: string; wardCode: string }) => void
}

/**
 * No administrative-unit lookup endpoint exists in api-contract.md yet (province/ward
 * are only ever returned embedded in Citizen/Facility responses, never listed standalone),
 * so this is plain code entry rather than a cascading fetched dropdown. Swap for a real
 * cascading select once `GET /administrative-units` (or similar) is added to the backend.
 */
export default function AdminUnitPicker({ provinceCode, wardCode, provinceName, wardName, onChange }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label htmlFor="adminunitpicker-1" className="mb-1.5 block text-sm font-semibold text-gray-700">
          Mã tỉnh/thành {provinceName && <span className="font-normal text-gray-500">({provinceName})</span>}
        </label>
        <input id="adminunitpicker-1"
          value={provinceCode}
          onChange={(e) => onChange({ provinceCode: e.target.value, wardCode })}
          placeholder="VD: 01"
          className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
        />
      </div>
      <div>
        <label htmlFor="adminunitpicker-2" className="mb-1.5 block text-sm font-semibold text-gray-700">
          Mã phường/xã {wardName && <span className="font-normal text-gray-500">({wardName})</span>}
        </label>
        <input id="adminunitpicker-2"
          value={wardCode}
          onChange={(e) => onChange({ provinceCode, wardCode: e.target.value })}
          placeholder="VD: 00001"
          className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
        />
      </div>
    </div>
  )
}
