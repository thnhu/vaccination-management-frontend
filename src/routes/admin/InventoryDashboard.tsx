import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, TriangleAlert } from 'lucide-react'
import { getAllFacilities, type FacilityResponse } from '@/lib/api/facilities'
import { getFacilityBatches, recallBatch } from '@/lib/api/batches'
import type { VaccineBatchResponse } from '@/lib/types/batch'
import { apiErrorMessage } from '@/lib/utils/errorMessages'
import { todayLocal } from '@/lib/utils/validators'
import BatchCard from '@/components/domain/BatchCard'
import EmptyState from '@/components/ui/EmptyState'
import ErrorBanner from '@/components/ui/ErrorBanner'
import FieldError from '@/components/ui/FieldError'
import LoadingState from '@/components/ui/LoadingState'
import Modal from '@/components/ui/Modal'

const recallBtn =
  'inline-flex min-h-11 items-center justify-center rounded-lg border border-danger px-4 text-base font-semibold text-danger hover:bg-danger-soft'

export default function InventoryDashboard() {
  const [facilities, setFacilities] = useState<FacilityResponse[]>([])
  const [facilityId, setFacilityId] = useState<number | null>(null)
  const [batches, setBatches] = useState<VaccineBatchResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [recallTarget, setRecallTarget] = useState<VaccineBatchResponse | null>(null)
  const [confirmText, setConfirmText] = useState('')
  const [recalling, setRecalling] = useState(false)
  const [recallError, setRecallError] = useState('')
  const [notice, setNotice] = useState('')
  const [opener, setOpener] = useState<HTMLElement | null>(null)
  const noticeRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    document.title = 'Tồn kho – Sổ Tiêm Chủng'
  }, [])

  useEffect(() => {
    setLoading(true)
    setError('')
    getAllFacilities()
      .then((all) => {
        const active = all.filter((f) => f.active)
        setFacilities(active)
        if (active.length > 0) setFacilityId((cur) => cur ?? active[0].id)
        else setLoading(false)
      })
      .catch(() => {
        setError('Không tải được danh sách cơ sở. Kiểm tra kết nối mạng rồi thử lại.')
        setLoading(false)
      })
  }, [reloadKey])

  // `quiet` keeps the current list on screen while refreshing (after a recall), so focus is not lost.
  function loadBatches(id: number, quiet = false) {
    if (!quiet) setLoading(true)
    setError('')
    getFacilityBatches(id)
      .then(setBatches)
      .catch(() => setError('Không tải được danh sách lô. Kiểm tra kết nối mạng rồi thử lại.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (facilityId) loadBatches(facilityId)
  }, [facilityId, reloadKey])

  async function handleRecall() {
    if (!recallTarget || confirmText.trim() !== recallTarget.batchNumber) return
    setRecalling(true)
    setRecallError('')
    try {
      await recallBatch(recallTarget.id)
      setNotice(`Đã thu hồi lô ${recallTarget.batchNumber}. Lô này bị chặn ở mọi quầy tiêm.`)
      setRecallTarget(null)
      setConfirmText('')
      setOpener(null)
      if (facilityId) loadBatches(facilityId, true)
      setTimeout(() => noticeRef.current?.focus(), 0)
    } catch (err: unknown) {
      setRecallError(apiErrorMessage(err))
    } finally {
      setRecalling(false)
    }
  }

  const today = todayLocal()
  const sorted = [...batches].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
  const activeAll = sorted.filter((b) => b.status === 'ACTIVE')
  // BE leaves past-expiry batches ACTIVE (C15): list them apart from usable stock.
  const usable = activeAll.filter((b) => b.expiryDate.slice(0, 10) >= today)
  const expired = activeAll.filter((b) => b.expiryDate.slice(0, 10) < today)
  const others = sorted.filter((b) => b.status !== 'ACTIVE')

  const openRecall = (b: VaccineBatchResponse, el: HTMLElement) => {
    setOpener(el)
    setRecallTarget(b)
    setConfirmText('')
    setRecallError('')
    setNotice('')
  }

  const batchWithRecall = (b: VaccineBatchResponse, fefo: boolean) => (
    <li key={b.id}>
      <BatchCard
        batch={b}
        fefo={fefo}
        footer={
          <div className="border-t border-gray-200 pt-3">
            <button
              type="button"
              onClick={(e) => openRecall(b, e.currentTarget)}
              aria-label={`Thu hồi lô ${b.batchNumber} (${b.vaccineName})`}
              className={`${recallBtn} w-full sm:w-auto`}
            >
              Thu hồi lô
            </button>
          </div>
        }
      />
    </li>
  )

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">Tồn kho</h1>
          <p className="mt-1 text-base text-gray-500">Các lô vắc xin theo trạng thái. Lô hết hạn trước nên dùng trước.</p>
        </div>
        {facilities.length === 1 && (
          <p className="text-base text-gray-700">
            Cơ sở: <span className="font-semibold text-gray-900">{facilities[0].name}</span>
          </p>
        )}
        {facilities.length > 1 && (
          <div className="w-full sm:w-72">
            <label htmlFor="inv-facility" className="block text-base font-medium text-gray-900">Cơ sở</label>
            <select
              id="inv-facility"
              value={facilityId ?? ''}
              onChange={(e) => { setFacilityId(Number(e.target.value)); setNotice('') }}
              className="mt-1.5 min-h-11 w-full rounded-lg border border-gray-400 bg-white px-4 text-base"
            >
              {facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
        )}
      </div>

      <p
        ref={noticeRef}
        tabIndex={-1}
        role="status"
        className={notice ? 'mt-5 flex items-start gap-2 rounded-xl border border-success-line bg-success-soft px-4 py-3 text-base font-medium text-success focus:outline-none' : 'sr-only'}
      >
        {notice && <CheckCircle2 size={20} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />}
        {notice}
      </p>

      {loading && (
        <div className="mt-5">
          <LoadingState label="Đang tải danh sách lô…" rows={3} />
        </div>
      )}

      {error && (
        <div className="mt-5">
          <ErrorBanner message={error} onRetry={() => setReloadKey((k) => k + 1)} />
        </div>
      )}

      {!loading && !error && (
        <>
          <section aria-labelledby="inv-usable" className="mt-8">
            <h2 id="inv-usable" className="text-xl font-semibold text-gray-900">Còn dùng được ({usable.length})</h2>
            {usable.length === 0 ? (
              <div className="mt-3">
                <EmptyState title="Không có lô nào còn dùng được." hint="Nhập lô mới ở mục “Nhập lô” để bổ sung tồn kho." />
              </div>
            ) : (
              <ul className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {usable.map((b, idx) => batchWithRecall(b, idx === 0))}
              </ul>
            )}
          </section>

          {expired.length > 0 && (
            <section aria-labelledby="inv-expired" className="mt-8">
              <h2 id="inv-expired" className="flex items-center gap-2 text-xl font-semibold text-danger">
                <TriangleAlert size={22} strokeWidth={1.75} aria-hidden="true" />
                Đã quá hạn ({expired.length})
              </h2>
              <p className="mt-0.5 text-base text-gray-500">
                Không dùng để tiêm. Hệ thống chưa tự chuyển các lô này sang “Hết hạn”.
              </p>
              <ul className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {expired.map((b) => batchWithRecall(b, false))}
              </ul>
            </section>
          )}

          {others.length > 0 && (
            <section aria-labelledby="inv-others" className="mt-8">
              <h2 id="inv-others" className="text-xl font-semibold text-gray-900">Không còn sử dụng ({others.length})</h2>
              <p className="mt-0.5 text-base text-gray-500">Các lô đã thu hồi, đã dùng hết hoặc đã được hệ thống chuyển sang “Hết hạn”.</p>
              <ul className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {others.map((b) => (
                  <li key={b.id}>
                    <BatchCard batch={b} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {recallTarget && (
        <Modal
          labelledBy="recall-title"
          describedBy="recall-desc"
          onClose={() => { if (!recalling) setRecallTarget(null) }}
          initialFocusId="recall-confirm"
          returnFocusTo={opener}
        >
          <form onSubmit={(e) => { e.preventDefault(); void handleRecall() }}>
            <h2 id="recall-title" className="flex items-center gap-2 text-xl font-semibold text-danger">
              <TriangleAlert size={22} strokeWidth={1.75} aria-hidden="true" />
              Thu hồi lô {recallTarget.batchNumber}?
            </h2>
            <p id="recall-desc" className="mt-2 text-base text-gray-700">
              Lô {recallTarget.batchNumber} ({recallTarget.vaccineName}, {recallTarget.facilityName}) sẽ bị chặn ngay lập tức ở
              mọi quầy tiêm và <strong className="font-semibold text-gray-900">không thể hoàn tác</strong>.{' '}
              <strong className="font-semibold text-gray-900">{recallTarget.remaining} liều</strong> còn lại sẽ không dùng được nữa.
              {recallTarget.expiryDate.slice(0, 10) < today && (
                <span className="mt-2 block text-gray-700">
                  Lô này đã quá hạn nhưng hệ thống chưa tự chuyển sang “Hết hạn”, nên cần thu hồi để chặn dùng nhầm.
                </span>
              )}
            </p>

            <label htmlFor="recall-confirm" className="mt-4 block text-base font-medium text-gray-900">
              Nhập số lô <span className="font-semibold tabular-nums">{recallTarget.batchNumber}</span> để xác nhận
            </label>
            <input
              id="recall-confirm"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              autoComplete="off"
              aria-describedby={`recall-desc recall-hint${recallError ? ' recall-error' : ''}`}
              aria-invalid={recallError ? true : undefined}
              className="mt-1.5 min-h-12 w-full rounded-lg border border-gray-400 bg-white px-4 text-base tabular-nums"
            />
            <FieldError id="recall-error" message={recallError} />
            <p id="recall-hint" role="status" className="mt-1.5 min-h-5 text-sm text-gray-700">
              {recalling
                ? ''
                : confirmText.trim() === recallTarget.batchNumber
                ? 'Đã khớp. Có thể bấm “Xác nhận thu hồi”.'
                : 'Nhập đúng số lô để bật nút thu hồi.'}
            </p>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setRecallTarget(null)}
                disabled={recalling}
                className="inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-gray-400 bg-white px-5 text-base font-semibold text-gray-700 hover:bg-gray-100 sm:w-auto"
              >
                Không thu hồi
              </button>
              <button
                type="submit"
                aria-disabled={confirmText.trim() !== recallTarget.batchNumber || recalling}
                aria-describedby="recall-hint"
                className={`inline-flex min-h-12 w-full items-center justify-center rounded-lg px-5 text-base font-semibold sm:w-auto ${
                  confirmText.trim() !== recallTarget.batchNumber || recalling
                    ? 'cursor-not-allowed border border-danger-line bg-danger-soft text-danger'
                    : 'bg-danger text-white hover:opacity-90'
                }`}
              >
                {recalling ? 'Đang thu hồi…' : 'Xác nhận thu hồi'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
