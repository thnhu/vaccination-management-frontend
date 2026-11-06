import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAllFacilities, type FacilityResponse } from '@/lib/api/facilities'
import { getFacilityBatches } from '@/lib/api/batches'
import type { VaccineBatchResponse } from '@/lib/types/batch'
import { todayLocal } from '@/lib/utils/validators'
import BatchCard from '@/components/domain/BatchCard'
import { useRecordFlow } from './recordFlowStorage'

export default function BatchSelectStep() {
  const navigate = useNavigate()
  const { appointment, selectedBatch, setSelectedBatch, setStep } = useRecordFlow()

  const [facilities, setFacilities] = useState<FacilityResponse[]>([])
  const [facilityId, setFacilityId] = useState<number | null>(null)
  const [batches, setBatches] = useState<VaccineBatchResponse[]>([])
  const [loadingFacilities, setLoadingFacilities] = useState(true)
  const [loadingBatches, setLoadingBatches] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!appointment) {
      navigate('/staff/queue', { replace: true })
      return
    }
    getAllFacilities()
      .then((all) => {
        const active = all.filter((f) => f.active)
        setFacilities(active)
        const match = active.find((f) => f.name === appointment.facilityName)
        if (match) setFacilityId(match.id)
      })
      .catch(() => setError('Không thể tải danh sách cơ sở.'))
      .finally(() => setLoadingFacilities(false))
  }, [appointment, navigate])

  useEffect(() => {
    if (!facilityId) return
    setLoadingBatches(true)
    setError('')
    getFacilityBatches(facilityId)
      .then(setBatches)
      .catch(() => setError('Không thể tải danh sách lô vaccine tại cơ sở này.'))
      .finally(() => setLoadingBatches(false))
  }, [facilityId])

  if (!appointment) return null

  const eligible = batches
    .filter((b) => b.vaccineName === appointment.vaccineName)
    // BE leaves past-expiry batches ACTIVE (found in M4 walkthrough, C15) — never offer an expired batch for injection.
    .filter((b) => b.status === 'ACTIVE' && b.remaining > 0 && b.expiryDate >= todayLocal())
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))

  const unavailable = batches.filter(
    (b) => b.vaccineName === appointment.vaccineName && !(b.status === 'ACTIVE' && b.remaining > 0 && b.expiryDate >= todayLocal()),
  )

  return (
    <div>
      <p className="text-sm font-semibold text-primary-600">Bước 2/3</p>
      <h1 className="mt-1 text-2xl font-bold text-gray-900">Chọn lô vaccine — {appointment.vaccineName}</h1>
      <p className="mt-1 text-sm text-gray-500">
        Chỉ hiển thị lô đang <span className="font-semibold">ACTIVE</span> và còn hàng. Ưu tiên lô hạn gần nhất (FEFO).
      </p>

      {facilities.length > 1 && (
        <div className="mt-4 max-w-xs">
          <label className="mb-1.5 block text-sm font-semibold text-gray-700">Cơ sở</label>
          <select
            value={facilityId ?? ''}
            onChange={(e) => setFacilityId(Number(e.target.value))}
            className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
          >
            <option value="" disabled>Chọn cơ sở...</option>
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </div>
      )}

      {(loadingFacilities || loadingBatches) && (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-xl bg-gray-100" />
          ))}
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</div>
      )}

      {!loadingFacilities && !loadingBatches && !error && facilityId && (
        <>
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {eligible.map((b) => (
              <BatchCard
                key={b.id}
                batch={b}
                selectable
                selected={selectedBatch?.id === b.id}
                onSelect={setSelectedBatch}
                fefo={b.id === eligible[0]?.id}
              />
            ))}
          </div>

          {eligible.length === 0 && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-700">
              Không còn lô nào khả dụng cho vaccine này tại cơ sở đã chọn. Vui lòng báo quản trị viên nhập thêm lô hoặc
              chuyển bệnh nhân sang cơ sở khác.
            </div>
          )}

          {unavailable.length > 0 && (
            <details className="mt-4">
              <summary className="cursor-pointer text-sm text-gray-400">
                {unavailable.length} lô không khả dụng (hết hạn / đã thu hồi / hết hàng)
              </summary>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 opacity-70">
                {unavailable.map((b) => <BatchCard key={b.id} batch={b} />)}
              </div>
            </details>
          )}
        </>
      )}

      <div className="mt-6 flex gap-3">
        <button
          onClick={() => setStep(1)}
          className="flex-1 rounded-xl border border-gray-300 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
        >
          ← Quay lại
        </button>
        <button
          onClick={() => setStep(3)}
          disabled={!selectedBatch}
          className="flex-1 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Tiếp tục →
        </button>
      </div>
    </div>
  )
}
