import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ChevronDown, TriangleAlert } from 'lucide-react'
import { getAllFacilities, type FacilityResponse } from '@/lib/api/facilities'
import { getFacilityBatches } from '@/lib/api/batches'
import type { VaccineBatchResponse } from '@/lib/types/batch'
import { todayLocal } from '@/lib/utils/validators'
import BatchCard from '@/components/domain/BatchCard'
import { useRecordFlow } from './recordFlowStorage'
import FlowSteps from './FlowSteps'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'

const primaryBtn =
  'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500'
const secondaryBtn =
  'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-gray-400 bg-white px-5 text-base font-semibold text-gray-700 hover:bg-gray-100'

export default function BatchSelectStep() {
  const navigate = useNavigate()
  const { appointment, selectedBatch, setSelectedBatch, setStep } = useRecordFlow()

  const [facilities, setFacilities] = useState<FacilityResponse[]>([])
  const [facilityId, setFacilityId] = useState<number | null>(null)
  const [batches, setBatches] = useState<VaccineBatchResponse[]>([])
  const [loadingFacilities, setLoadingFacilities] = useState(true)
  const [loadingBatches, setLoadingBatches] = useState(false)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    document.title = 'Ghi nhận tiêm – Bước 2: Chọn lô – Sổ Tiêm Chủng'
    headingRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!appointment) {
      navigate('/staff/queue', { replace: true })
      return
    }
    setLoadingFacilities(true)
    getAllFacilities()
      .then((all) => {
        const active = all.filter((f) => f.active)
        setFacilities(active)
        const match = active.find((f) => f.name === appointment.facilityName)
        if (match) setFacilityId(match.id)
      })
      .catch(() => setError('Không tải được danh sách cơ sở. Kiểm tra kết nối mạng rồi thử lại.'))
      .finally(() => setLoadingFacilities(false))
  }, [appointment, navigate, reloadKey])

  useEffect(() => {
    if (!facilityId) return
    setLoadingBatches(true)
    setError('')
    getFacilityBatches(facilityId)
      .then(setBatches)
      .catch(() => setError('Không tải được danh sách lô vắc xin tại cơ sở này. Kiểm tra kết nối mạng rồi thử lại.'))
      .finally(() => setLoadingBatches(false))
  }, [facilityId, reloadKey])

  if (!appointment) return null

  const eligible = batches
    .filter((b) => b.vaccineName === appointment.vaccineName)
    // BE leaves past-expiry batches ACTIVE (found in M4 walkthrough, C15) — never offer an expired batch for injection.
    .filter((b) => b.status === 'ACTIVE' && b.remaining > 0 && b.expiryDate >= todayLocal())
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))

  const unavailable = batches.filter(
    (b) => b.vaccineName === appointment.vaccineName && !(b.status === 'ACTIVE' && b.remaining > 0 && b.expiryDate >= todayLocal()),
  )

  const loading = loadingFacilities || loadingBatches

  return (
    <div className="max-w-2xl">
      <FlowSteps current={2} />
      <h1 ref={headingRef} tabIndex={-1} className="mt-5 text-2xl font-bold text-gray-900 focus:outline-none lg:text-3xl">
        Chọn lô vắc xin
      </h1>
      <p className="mt-1 text-lg font-semibold text-gray-900">{appointment.vaccineName}</p>
      <p className="mt-1 max-w-prose text-base text-gray-500">
        Chỉ hiển thị lô đang hoạt động, còn hàng và chưa hết hạn. Nên chọn lô có hạn gần nhất để dùng trước.
      </p>

      {facilities.length > 1 && (
        <div className="mt-5 max-w-xs">
          <label htmlFor="batch-facility" className="block text-base font-medium text-gray-900">Cơ sở</label>
          <select
            id="batch-facility"
            value={facilityId ?? ''}
            onChange={(e) => setFacilityId(Number(e.target.value))}
            className="mt-1.5 min-h-11 w-full rounded-lg border border-gray-400 bg-white px-4 text-base"
          >
            <option value="" disabled>Chọn cơ sở…</option>
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </div>
      )}

      {loading && (
        <div className="mt-5">
          <LoadingState label="Đang tải danh sách lô…" rows={2} />
        </div>
      )}

      {error && (
        <div className="mt-5">
          <ErrorBanner message={error} onRetry={() => setReloadKey((k) => k + 1)} />
        </div>
      )}

      {!loading && !error && facilityId && (
        <>
          {eligible.length > 0 && (
          <fieldset className="mt-5">
            <legend className="sr-only">Chọn một lô để tiêm</legend>
            <div className="grid grid-cols-1 gap-3">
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
          </fieldset>
          )}

          {eligible.length === 0 && (
            <div role="alert" className="flex items-start gap-3 rounded-xl border border-warning-line bg-warning-soft p-4 text-base text-gray-900">
              <TriangleAlert size={22} strokeWidth={1.75} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
              <p>
                <span className="font-semibold text-warning">Không còn lô nào khả dụng cho vắc xin này tại cơ sở đã chọn.</span>{' '}
                Hãy báo quản trị viên nhập thêm lô, hoặc chuyển bệnh nhân sang cơ sở khác.
              </p>
            </div>
          )}

          {unavailable.length > 0 && (
            <details className="group mt-5" open={eligible.length === 0}>
              <summary className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-base font-medium text-gray-900">
                <ChevronDown size={18} strokeWidth={1.75} className="transition-transform group-open:rotate-180" aria-hidden="true" />
                {unavailable.length} lô không khả dụng (hết hạn, đã thu hồi hoặc hết hàng)
              </summary>
              <div className="mt-3 grid grid-cols-1 gap-3">
                {unavailable.map((b) => <BatchCard key={b.id} batch={b} />)}
              </div>
            </details>
          )}
        </>
      )}

      <p id="batch-next-hint" role="status" className="mt-6 text-sm text-gray-500">
        {!selectedBatch ? 'Chọn một lô để tiếp tục.' : ''}
      </p>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <button type="button" onClick={() => setStep(1)} className={`${secondaryBtn} sm:w-auto`}>
          <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
          Quay lại
        </button>
        <button
          type="button"
          onClick={() => selectedBatch && setStep(3)}
          aria-disabled={!selectedBatch}
          aria-describedby="batch-next-hint"
          className={`${primaryBtn} sm:w-auto sm:min-w-48 ${!selectedBatch ? 'cursor-not-allowed bg-gray-200 text-gray-500 hover:bg-gray-200' : ''}`}
        >
          Tiếp tục
        </button>
      </div>
    </div>
  )
}
