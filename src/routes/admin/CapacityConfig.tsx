import { useEffect, useState } from 'react'
import { getAllFacilities, getCurrentCapacity, addCapacity, type FacilityResponse, type FacilityCapacityResponse } from '@/lib/api/facilities'
import { apiErrorMessage } from '@/lib/utils/errorMessages'
import { isPositiveInt } from '@/lib/utils/validators'
import CapacityTimeline from '@/components/domain/CapacityTimeline'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'

export default function CapacityConfig() {
  const [facilities, setFacilities] = useState<FacilityResponse[]>([])
  const [facilityId, setFacilityId] = useState<number | null>(null)
  const [current, setCurrent] = useState<FacilityCapacityResponse | null>(null)
  // Session-local history — api-contract.md only exposes "current capacity", not a
  // list-all-history endpoint, so entries added this session are tracked here to render
  // a timeline; a real history list would need a backend endpoint to back it fully.
  const [sessionEntries, setSessionEntries] = useState<FacilityCapacityResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [maxSlots, setMaxSlots] = useState('')
  const [effectiveFrom, setEffectiveFrom] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    getAllFacilities()
      .then((all) => {
        const active = all.filter((f) => f.active)
        setFacilities(active)
        if (active.length > 0) setFacilityId(active[0].id)
      })
      .catch(() => setError('Không thể tải danh sách cơ sở.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!facilityId) return
    setLoading(true)
    setSessionEntries([])
    getCurrentCapacity(facilityId)
      .then(setCurrent)
      .catch(() => setCurrent(null))
      .finally(() => setLoading(false))
  }, [facilityId])

  async function handleSubmit() {
    if (!facilityId || !maxSlots || !effectiveFrom) return
    if (!isPositiveInt(maxSlots)) {
      setSubmitError('Số slot/ngày phải là số nguyên dương.')
      return
    }
    setSubmitting(true)
    setSubmitError('')
    try {
      const created = await addCapacity(facilityId, { maxSlotsPerDay: Number(maxSlots), effectiveFrom })
      setSessionEntries((e) => [...e, created])
      if (new Date(effectiveFrom) <= new Date()) setCurrent(created)
      setMaxSlots('')
      setEffectiveFrom('')
    } catch (err: unknown) {
      // HTTP 409 = optimistic-lock conflict on FacilityCapacity.version — another admin edited concurrently
      const status = (err as { response?: { status?: number } })?.response?.status
      setSubmitError(status === 409 ? 'Cấu hình đã bị thay đổi bởi người khác. Vui lòng tải lại và thử lại.' : apiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const timelineEntries = current ? [current, ...sessionEntries.filter((e) => e.id !== current.id)] : sessionEntries

  return (
    <div className="max-w-lg">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Cấu hình công suất</h1>
          <p className="mt-1 text-sm text-gray-500">Timeline effective_from, optimistic lock.</p>
        </div>
        {facilities.length > 1 && (
          <select
            aria-label="Chọn cơ sở"
            value={facilityId ?? ''}
            onChange={(e) => setFacilityId(Number(e.target.value))}
            className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm"
          >
            {facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        )}
      </div>

      {error && <ErrorBanner message={error} className="mt-5" />}

      {loading ? (
        <LoadingState />
      ) : (
        <>
          <div className="mt-5 rounded-xl border border-gray-200 bg-white p-5">
            <CapacityTimeline entries={timelineEntries} currentId={current?.id} />
          </div>

          <div className="mt-5 rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-semibold text-gray-900">Thêm cấu hình mới</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="capacityconfig-1" className="mb-1 block text-xs font-medium text-gray-500">Số slot/ngày</label>
                <input id="capacityconfig-1"
                  type="number"
                  value={maxSlots}
                  onChange={(e) => setMaxSlots(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="capacityconfig-2" className="mb-1 block text-xs font-medium text-gray-500">Hiệu lực từ ngày</label>
                <input id="capacityconfig-2"
                  type="date"
                  value={effectiveFrom}
                  onChange={(e) => setEffectiveFrom(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm"
                />
              </div>
            </div>
            {submitError && <p role="alert" className="mt-2 text-sm text-red-600">{submitError}</p>}
            <button
              onClick={handleSubmit}
              disabled={!maxSlots || !effectiveFrom || submitting}
              className="mt-3 w-full rounded-xl bg-primary-600 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-40"
            >
              {submitting ? 'Đang lưu...' : 'Lưu cấu hình'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
