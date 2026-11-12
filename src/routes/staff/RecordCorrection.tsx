import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Info, Search, TriangleAlert } from 'lucide-react'
import { getCitizenRecords, invalidateRecord } from '@/lib/api/records'
import type { VaccinationRecordResponse } from '@/lib/types/record'
import { formatDateVN } from '@/lib/utils/dateUtils'
import { apiErrorMessage } from '@/lib/utils/errorMessages'
import { isPositiveInt } from '@/lib/utils/validators'
import RecordLineage from '@/components/domain/RecordLineage'
import EmptyState from '@/components/ui/EmptyState'
import ErrorBanner from '@/components/ui/ErrorBanner'
import FieldError from '@/components/ui/FieldError'
import LoadingState from '@/components/ui/LoadingState'

const secondaryBtn =
  'inline-flex min-h-12 items-center justify-center rounded-lg border border-gray-400 bg-white px-5 text-base font-semibold text-gray-700 hover:bg-gray-100'
const dangerBtn =
  'inline-flex min-h-12 items-center justify-center rounded-lg bg-danger px-5 text-base font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500'

function describe(r: VaccinationRecordResponse) {
  return `${r.vaccineName}, mũi ${r.doseNumber}, ngày ${formatDateVN(r.administeredAt)}`
}

export default function RecordCorrection() {
  const [citizenId, setCitizenId] = useState('')
  const [records, setRecords] = useState<VaccinationRecordResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [searched, setSearched] = useState(false)

  const [invalidatingId, setInvalidatingId] = useState<number | null>(null)
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [invalidateError, setInvalidateError] = useState('')
  const [notice, setNotice] = useState('')

  const idRef = useRef<HTMLInputElement>(null)
  const reasonRef = useRef<HTMLTextAreaElement>(null)
  const noticeRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    document.title = 'Đính chính bản ghi – Sổ Tiêm Chủng'
  }, [])

  // Opening the form moves focus into it.
  useEffect(() => {
    if (invalidatingId !== null) reasonRef.current?.focus()
  }, [invalidatingId])

  async function handleSearch() {
    setNotice('')
    if (!isPositiveInt(citizenId)) {
      setFieldError('Mã công dân phải là số nguyên dương, ví dụ 12.')
      idRef.current?.focus()
      return
    }
    setFieldError('')
    const id = Number(citizenId)
    setLoading(true)
    setError('')
    setSearched(true)
    setInvalidatingId(null)
    try {
      const data = await getCitizenRecords(id)
      setRecords(data)
    } catch (err: unknown) {
      setError(apiErrorMessage(err))
      setRecords([])
    } finally {
      setLoading(false)
    }
  }

  async function handleInvalidate(target: VaccinationRecordResponse) {
    if (!reason.trim()) return
    setSubmitting(true)
    setInvalidateError('')
    try {
      const invalidated = await invalidateRecord(target.id, reason.trim())
      const id2 = Number(citizenId)
      // getCitizenRecords always filters to VALID only (per api-contract.md), so the
      // just-invalidated record would vanish on a plain refetch — keep it locally and
      // merge in the fresh VALID list (which now includes the new correction record).
      let fresh: VaccinationRecordResponse[] | null = null
      try {
        fresh = id2 ? await getCitizenRecords(id2) : []
      } catch {
        fresh = null // the invalidation itself already succeeded
      }
      setRecords(
        fresh
          ? [invalidated, ...fresh.filter((r) => r.id !== invalidated.id)]
          : [invalidated, ...records.filter((r) => r.id !== invalidated.id)],
      )
      setInvalidatingId(null)
      setReason('')
      setNotice(
        fresh
          ? `Đã vô hiệu hóa bản ghi ${describe(target)} và tạo bản đính chính.`
          : `Đã vô hiệu hóa bản ghi ${describe(target)}, nhưng chưa tải lại được danh sách. Hãy tìm lại để xem bản đính chính.`,
      )
      setTimeout(() => noticeRef.current?.focus(), 0)
    } catch (err: unknown) {
      // Show the failure next to the form, so the record list stays visible.
      setInvalidateError(apiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  // Each correction record points back via replacesRecordId — map original id -> its correction, then
  // render one lineage chain per original (non-correction) record.
  const replacedByMap = Object.fromEntries(
    records.filter((r) => r.replacesRecordId != null).map((r) => [r.replacesRecordId as number, r]),
  )
  const roots = records.filter((r) => r.replacesRecordId == null)

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">Đính chính bản ghi</h1>
      <p className="mt-1 text-base text-gray-500">Tra cứu bản ghi tiêm của công dân và vô hiệu hóa bản ghi sai.</p>

      <div className="mt-6 space-y-6">
      <div className="grid grid-cols-1 items-start gap-6 rounded-xl border border-gray-200 bg-white p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] lg:gap-10">
        <div>
        <h2 className="text-lg font-semibold text-gray-900">Tìm công dân</h2>
        <p className="mt-3 flex items-start gap-2 rounded-lg bg-gray-100 px-3 py-2.5 text-base text-gray-700">
          <Info size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
          Bản ghi không sửa hoặc xóa trực tiếp được. Hãy vô hiệu hóa bản ghi sai; hệ thống tạo bản đính chính và vẫn giữ bản gốc.
        </p>
        </div>
      <form
        onSubmit={(e) => { e.preventDefault(); void handleSearch() }}
        role="search"
      >
        <label htmlFor="correction-citizen" className="block text-base font-medium text-gray-900">Mã công dân</label>
        <p id="correction-citizen-hint" className="mt-0.5 text-sm text-gray-500">
          Nhập mã số của công dân cần tra cứu bản ghi tiêm.
        </p>
        <div className="mt-2 flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              size={18}
              strokeWidth={1.75}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              aria-hidden="true"
            />
            <input
              id="correction-citizen"
              ref={idRef}
              value={citizenId}
              onChange={(e) => { setCitizenId(e.target.value); setFieldError('') }}
              inputMode="numeric"
              autoComplete="off"
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={`correction-citizen-hint${fieldError ? ' correction-citizen-error' : ''}`}
              className="min-h-12 w-full rounded-lg border border-gray-400 bg-white pl-10 pr-4 text-base"
            />
          </div>
          <button
            type="submit"
            disabled={!citizenId || loading}
            className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-lg bg-primary-600 px-6 text-base font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
          >
            Tìm
          </button>
        </div>
        <FieldError id="correction-citizen-error" message={fieldError} />
      </form>
      </div>

      <div className="min-w-0">
      <p
        ref={noticeRef}
        tabIndex={-1}
        role="status"
        className={notice ? 'mt-5 flex items-start gap-2 rounded-xl border border-success-line bg-success-soft px-4 py-3 text-base font-medium text-success focus:outline-none' : 'sr-only'}
      >
        {notice && <CheckCircle2 size={20} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />}
        {notice}
      </p>

      {/* Result count is announced to screen readers once a search finishes. */}
      <p role="status" className="sr-only">
        {!loading && !error && searched ? (records.length > 0 ? `Tìm thấy ${records.length} bản ghi.` : 'Không có bản ghi nào.') : ''}
      </p>

      <div className="mt-5">
        {loading && <LoadingState label="Đang tìm bản ghi…" rows={2} />}

        {error && <ErrorBanner message={error} />}

        {!loading && !error && searched && records.length === 0 && (
          <EmptyState title="Công dân này chưa có bản ghi tiêm chủng nào." hint="Kiểm tra lại mã công dân rồi tìm lại." />
        )}

        {!loading && !error && records.length > 0 && (
          <>
          <h2 className="mb-4 text-xl font-semibold text-gray-900">Bản ghi tiêm chủng của công dân</h2>
          <ul className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
            {roots.map((root) => {
              const replacement = replacedByMap[root.id]
              const target = replacement ?? root
              const open = invalidatingId === target.id
              return (
                <li key={root.id} className="space-y-3">
                  <RecordLineage record={root} replacedBy={replacement} />

                  {root.status === 'INVALID' && !replacement && (
                    <p className="flex items-start gap-2 text-base text-gray-700">
                      <TriangleAlert size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
                      Chưa thấy bản đính chính thay thế cho bản ghi vô hiệu này trong danh sách.
                    </p>
                  )}

                  {target.status === 'VALID' && !open && (
                    <button
                      type="button"
                      id={`correct-btn-${target.id}`}
                      onClick={() => { setInvalidatingId(target.id); setReason(''); setInvalidateError(''); setNotice('') }}
                      aria-label={`Vô hiệu hóa và đính chính bản ghi ${describe(target)}`}
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border-2 border-danger px-4 text-base font-semibold text-danger hover:bg-danger-soft"
                    >
                      Vô hiệu hóa và đính chính
                    </button>
                  )}

                  {target.status === 'VALID' && open && (
                    <div role="group" aria-labelledby={`correct-title-${target.id}`} aria-describedby={`correct-desc-${target.id}`} className="rounded-xl border border-danger-line bg-white p-6">
                      <h3 id={`correct-title-${target.id}`} className="flex items-center gap-2 text-lg font-semibold text-danger">
                        <TriangleAlert size={20} strokeWidth={1.75} aria-hidden="true" />
                        Vô hiệu hóa bản ghi này?
                      </h3>
                      <p id={`correct-desc-${target.id}`} className="mt-1 text-base text-gray-700">
                        Bản ghi {describe(target)}, lô {target.batchNumber}, của công dân mã {citizenId} sẽ chuyển sang “Vô hiệu” và hệ thống tạo bản đính chính thay thế. Việc
                        này không thể hoàn tác; bản gốc vẫn được lưu lại để đối chiếu.
                      </p>

                      <label htmlFor={`correct-reason-${target.id}`} className="mt-3 block text-base font-medium text-gray-900">
                        Lý do đính chính (bắt buộc)
                      </label>
                      <textarea
                        id={`correct-reason-${target.id}`}
                        ref={reasonRef}
                        value={reason}
                        onChange={(e) => { setReason(e.target.value); setInvalidateError('') }}
                        rows={3}
                        aria-required="true"
                        aria-describedby={`correct-hint-${target.id}${invalidateError ? ` correct-error-${target.id}` : ''}`}
                        aria-invalid={invalidateError ? true : undefined}
                        className="mt-1.5 w-full rounded-lg border border-gray-400 bg-white px-4 py-2.5 text-base placeholder:text-gray-500"
                        placeholder="Ví dụ: ghi nhầm số lô, đã xác minh lại với bệnh nhân"
                      />
                      <FieldError id={`correct-error-${target.id}`} message={invalidateError} />
                      <p id={`correct-hint-${target.id}`} role="status" className="mt-1.5 text-sm text-gray-700">
                        {!reason.trim() && !submitting ? 'Nhập lý do để bật nút xác nhận.' : ''}
                      </p>

                      <div className="mt-4 flex flex-wrap justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setInvalidatingId(null)
                            setReason('')
                            setInvalidateError('')
                            // The trigger button returns on the next render: give focus back to it.
                            setTimeout(() => document.getElementById(`correct-btn-${target.id}`)?.focus(), 0)
                          }}
                          disabled={submitting}
                          className={secondaryBtn}
                        >
                          Không, giữ nguyên bản ghi
                        </button>
                        <button
                          type="button"
                          onClick={() => handleInvalidate(target)}
                          disabled={!reason.trim() || submitting}
                          className={dangerBtn}
                        >
                          {submitting ? 'Đang xử lý…' : 'Xác nhận vô hiệu hóa'}
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          </>
        )}
      </div>
      </div>
      </div>
    </div>
  )
}
