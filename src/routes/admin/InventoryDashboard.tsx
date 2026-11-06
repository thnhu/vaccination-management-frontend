import { useEffect, useState } from 'react'
import { getAllFacilities, type FacilityResponse } from '@/lib/api/facilities'
import { getFacilityBatches, recallBatch } from '@/lib/api/batches'
import type { VaccineBatchResponse } from '@/lib/types/batch'
import { getErrorMessage } from '@/lib/utils/errorMessages'
import BatchCard from '@/components/domain/BatchCard'

export default function InventoryDashboard() {
  const [facilities, setFacilities] = useState<FacilityResponse[]>([])
  const [facilityId, setFacilityId] = useState<number | null>(null)
  const [batches, setBatches] = useState<VaccineBatchResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [recallTarget, setRecallTarget] = useState<VaccineBatchResponse | null>(null)
  const [confirmText, setConfirmText] = useState('')
  const [recalling, setRecalling] = useState(false)
  const [recallError, setRecallError] = useState('')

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

  function loadBatches(id: number) {
    setLoading(true)
    getFacilityBatches(id)
      .then(setBatches)
      .catch(() => setError('Không thể tải danh sách lô.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (facilityId) loadBatches(facilityId)
  }, [facilityId])

  async function handleRecall() {
    if (!recallTarget || confirmText !== recallTarget.batchNumber) return
    setRecalling(true)
    setRecallError('')
    try {
      await recallBatch(recallTarget.id)
      setRecallTarget(null)
      setConfirmText('')
      if (facilityId) loadBatches(facilityId)
    } catch (err: unknown) {
      const code = (err as { response?: { data?: { code?: number } } })?.response?.data?.code ?? 9999
      setRecallError(getErrorMessage(code))
    } finally {
      setRecalling(false)
    }
  }

  const sorted = [...batches].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
  const activeSorted = sorted.filter((b) => b.status === 'ACTIVE')
  const otherSorted = sorted.filter((b) => b.status !== 'ACTIVE')

  return (
    <div>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tồn kho</h1>
          <p className="mt-1 text-sm text-gray-500">Danh sách lô theo trạng thái, FEFO, thu hồi.</p>
        </div>
        {facilities.length > 1 && (
          <select
            value={facilityId ?? ''}
            onChange={(e) => setFacilityId(Number(e.target.value))}
            className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm"
          >
            {facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        )}
      </div>

      {loading && (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-44 animate-pulse rounded-xl bg-gray-100" />)}
        </div>
      )}

      {error && <div className="mt-5 rounded-xl bg-red-50 px-5 py-4 text-sm text-red-700">{error}</div>}

      {!loading && !error && (
        <>
          <h2 className="mt-6 text-sm font-semibold uppercase tracking-widest text-gray-400">
            Đang hoạt động ({activeSorted.length})
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {activeSorted.map((b, idx) => (
              <div key={b.id} className="space-y-2">
                <BatchCard batch={b} fefo={idx === 0} />
                <button
                  onClick={() => { setRecallTarget(b); setConfirmText(''); setRecallError('') }}
                  className="w-full rounded-lg border border-red-200 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  Thu hồi lô
                </button>
              </div>
            ))}
            {activeSorted.length === 0 && (
              <p className="col-span-3 py-6 text-center text-sm text-gray-400">Không có lô nào đang hoạt động.</p>
            )}
          </div>

          {otherSorted.length > 0 && (
            <>
              <h2 className="mt-6 text-sm font-semibold uppercase tracking-widest text-gray-400">
                Khác ({otherSorted.length})
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {otherSorted.map((b) => <BatchCard key={b.id} batch={b} />)}
              </div>
            </>
          )}
        </>
      )}

      {/* Recall confirmation modal */}
      {recallTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6">
            <h3 className="text-lg font-bold text-red-700">Thu hồi lô {recallTarget.batchNumber}?</h3>
            <p className="mt-2 text-sm text-gray-600">
              Hành động này sẽ chặn lô ngay lập tức khỏi mọi quầy tiêm và không thể hoàn tác. Còn{' '}
              <span className="font-semibold">{recallTarget.remaining}</span> liều chưa sử dụng.
            </p>
            <p className="mt-3 text-sm text-gray-600">
              Nhập chính xác số lô <span className="font-mono font-semibold">{recallTarget.batchNumber}</span> để xác nhận:
            </p>
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
            />
            {recallError && <p className="mt-2 text-sm text-red-600">{recallError}</p>}
            <div className="mt-4 flex gap-3">
              <button
                onClick={() => setRecallTarget(null)}
                className="flex-1 rounded-xl border border-gray-300 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Hủy
              </button>
              <button
                onClick={handleRecall}
                disabled={confirmText !== recallTarget.batchNumber || recalling}
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {recalling ? 'Đang thu hồi...' : 'Xác nhận thu hồi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
