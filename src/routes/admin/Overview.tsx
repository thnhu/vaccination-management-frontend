import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAllFacilities, type FacilityResponse } from '@/lib/api/facilities'
import { getAllVaccines } from '@/lib/api/vaccines'
import { getFacilityBatches } from '@/lib/api/batches'
import type { VaccineSummary } from '@/lib/types/vaccine'
import type { VaccineBatchResponse } from '@/lib/types/batch'
import { isExpiringSoon, formatDateVN } from '@/lib/utils/dateUtils'

export default function Overview() {
  const navigate = useNavigate()
  const [facilities, setFacilities] = useState<FacilityResponse[]>([])
  const [vaccines, setVaccines] = useState<VaccineSummary[]>([])
  const [batches, setBatches] = useState<VaccineBatchResponse[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getAllFacilities(), getAllVaccines()])
      .then(async ([f, v]) => {
        setFacilities(f)
        setVaccines(v)
        const active = f.filter((x) => x.active)
        const all = await Promise.all(active.map((x) => getFacilityBatches(x.id).catch(() => [])))
        setBatches(all.flat())
      })
      .finally(() => setLoading(false))
  }, [])

  const activeFacilities = facilities.filter((f) => f.active).length
  const activeVaccines = vaccines.filter((v) => v.active).length
  const activeBatches = batches.filter((b) => b.status === 'ACTIVE')
  const expiringSoon = activeBatches.filter((b) => isExpiringSoon(b.expiryDate))
  const recalled = batches.filter((b) => b.status === 'RECALLED')

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Tổng quan</h1>
      <p className="mt-1 text-sm text-gray-500">Tồn kho, cảnh báo FEFO, công suất hiện tại.</p>

      {loading ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-gray-100" />)}
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <button onClick={() => navigate('/admin/vaccines')} className="rounded-xl border border-gray-200 bg-white p-5 text-left hover:border-primary-300">
              <p className="text-2xl font-bold text-gray-900">{activeVaccines}</p>
              <p className="mt-0.5 text-xs text-gray-500">Vaccine đang cung cấp</p>
            </button>
            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <p className="text-2xl font-bold text-gray-900">{activeFacilities}</p>
              <p className="mt-0.5 text-xs text-gray-500">Cơ sở đang hoạt động</p>
            </div>
            <button onClick={() => navigate('/admin/inventory')} className="rounded-xl border border-gray-200 bg-white p-5 text-left hover:border-primary-300">
              <p className="text-2xl font-bold text-gray-900">{activeBatches.length}</p>
              <p className="mt-0.5 text-xs text-gray-500">Lô đang hoạt động</p>
            </button>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
              <p className="text-2xl font-bold text-amber-700">{expiringSoon.length}</p>
              <p className="mt-0.5 text-xs text-amber-600">Lô sắp hết hạn (≤30 ngày)</p>
            </div>
          </div>

          {expiringSoon.length > 0 && (
            <section className="mt-6">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-widest text-gray-500">Cảnh báo FEFO</h2>
              <div className="space-y-2">
                {expiringSoon
                  .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
                  .map((b) => (
                    <div key={b.id} className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-5 py-3">
                      <div>
                        <p className="text-sm font-semibold text-amber-800">{b.vaccineName} · {b.batchNumber}</p>
                        <p className="text-xs text-amber-600">{b.facilityName} · còn {b.remaining} liều</p>
                      </div>
                      <span className="text-sm font-semibold text-amber-700">{formatDateVN(b.expiryDate)}</span>
                    </div>
                  ))}
              </div>
            </section>
          )}

          {recalled.length > 0 && (
            <section className="mt-6">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-widest text-gray-500">Lô đã thu hồi</h2>
              <div className="space-y-2">
                {recalled.map((b) => (
                  <div key={b.id} className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-5 py-3">
                    <p className="text-sm font-semibold text-red-800">{b.vaccineName} · {b.batchNumber}</p>
                    <p className="text-xs text-red-600">{b.facilityName}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
