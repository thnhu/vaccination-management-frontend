import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Info } from 'lucide-react'
import { getAllFacilities, getCurrentCapacity, addCapacity, type FacilityResponse, type FacilityCapacityResponse } from '@/lib/api/facilities'
import { formatDateVN } from '@/lib/utils/dateUtils'
import { apiErrorMessage } from '@/lib/utils/errorMessages'
import { isPositiveInt, todayLocal } from '@/lib/utils/validators'
import FacilityHoursForm from './FacilityHoursForm'
import CapacityTimeline from '@/components/domain/CapacityTimeline'
import EmptyState from '@/components/ui/EmptyState'
import ErrorBanner from '@/components/ui/ErrorBanner'
import FieldError from '@/components/ui/FieldError'
import LoadingState from '@/components/ui/LoadingState'

const control = 'mt-1.5 min-h-11 w-full rounded-lg border border-gray-400 bg-white px-4 text-base'
const card = 'rounded-xl border border-gray-200 bg-white p-6'

export default function CapacityConfig() {
  const [facilities, setFacilities] = useState<FacilityResponse[]>([])
  const [facilitiesLoaded, setFacilitiesLoaded] = useState(false)
  const [facilityId, setFacilityId] = useState<number | null>(null)
  const [current, setCurrent] = useState<FacilityCapacityResponse | null>(null)
  // Session-local history — api-contract.md only exposes "current capacity", not a
  // list-all-history endpoint, so entries added this session are tracked here to render
  // a timeline; a real history list would need a backend endpoint to back it fully.
  const [sessionEntries, setSessionEntries] = useState<FacilityCapacityResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [maxSlots, setMaxSlots] = useState('')
  const [effectiveFrom, setEffectiveFrom] = useState('')
  const [slotsTouched, setSlotsTouched] = useState(false)
  const [dateTouched, setDateTouched] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [conflict, setConflict] = useState(false)
  const [notice, setNotice] = useState('')

  const noticeRef = useRef<HTMLParagraphElement>(null)
  const submitErrorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.title = 'Công suất – Sổ Tiêm Chủng'
  }, [])

  useEffect(() => {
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
      .finally(() => setFacilitiesLoaded(true))
  }, [reloadKey])

  useEffect(() => {
    if (!facilityId) return
    setLoading(true)
    setSessionEntries([])
    getCurrentCapacity(facilityId)
      .then((c) => { setCurrent(c); setError('') })
      .catch((err: unknown) => {
        // 404 = this facility has no capacity configured yet; anything else is a real failure.
        const status = (err as { response?: { status?: number } })?.response?.status
        setCurrent(null)
        if (status !== 404) setError('Không tải được cấu hình công suất hiện tại. Kiểm tra kết nối mạng rồi thử lại.')
      })
      .finally(() => setLoading(false))
  }, [facilityId, reloadKey])

  const today = todayLocal()
  const slotsError =
    maxSlots !== '' && !(/^\d+$/.test(maxSlots) && isPositiveInt(maxSlots))
      ? 'Nhập số nguyên dương, ví dụ 100.'
      : !maxSlots && slotsTouched
      ? 'Nhập số lượt tiêm tối đa mỗi ngày.'
      : ''
  const dateError = !effectiveFrom && dateTouched ? 'Chọn ngày bắt đầu áp dụng.' : ''
  // Never offer to save while the current configuration is unknown (it could be overwritten blindly).
  const unknownCurrent = !!error || loading
  const canSubmit = !!facilityId && !!maxSlots && !!effectiveFrom && !slotsError && !unknownCurrent
  const pastDate = !!effectiveFrom && effectiveFrom < today

  async function handleSubmit() {
    if (submitting) return
    if (!canSubmit) {
      setSlotsTouched(true)
      setDateTouched(true)
      if (!unknownCurrent) document.getElementById(!maxSlots || slotsError ? 'cap-slots' : 'cap-from')?.focus()
      return
    }
    setSubmitting(true)
    setSubmitError('')
    setConflict(false)
    setNotice('')
    try {
      const created = await addCapacity(facilityId!, { maxSlotsPerDay: Number(maxSlots), effectiveFrom })
      setSessionEntries((e) => [...e, created])
      // Only an entry that is already in force AND not older than the current one becomes "current".
      if (created.effectiveFrom.slice(0, 10) <= today && (!current || created.effectiveFrom >= current.effectiveFrom)) {
        setCurrent(created)
      }
      setNotice(`Đã lưu: ${created.maxSlotsPerDay} lượt tiêm mỗi ngày, áp dụng từ ngày ${formatDateVN(created.effectiveFrom)}.`)
      setMaxSlots('')
      setEffectiveFrom('')
      setSlotsTouched(false)
      setDateTouched(false)
      setTimeout(() => noticeRef.current?.focus(), 0)
    } catch (err: unknown) {
      // HTTP 409 = optimistic-lock conflict on FacilityCapacity.version — another admin edited concurrently
      const status = (err as { response?: { status?: number } })?.response?.status
      setConflict(status === 409)
      setSubmitError(
        status === 409
          ? 'Cấu hình vừa được người khác thay đổi. Hãy tải lại cấu hình mới nhất rồi nhập lại.'
          : apiErrorMessage(err),
      )
      setTimeout(() => submitErrorRef.current?.focus(), 0)
    } finally {
      setSubmitting(false)
    }
  }

  const timelineEntries = current ? [current, ...sessionEntries.filter((e) => e.id !== current.id)] : sessionEntries
  const selectedFacility = facilities.find((f) => f.id === facilityId)
  const facilityName = selectedFacility?.name

  const hint = !canSubmit && !submitting
    ? unknownCurrent
      ? 'Chưa tải được cấu hình hiện tại nên chưa thể lưu.'
      : !maxSlots && !effectiveFrom
      ? 'Còn thiếu: số lượt tiêm và ngày áp dụng.'
      : !maxSlots
      ? 'Còn thiếu: số lượt tiêm.'
      : !effectiveFrom
      ? 'Còn thiếu: ngày áp dụng.'
      : 'Sửa ô đang báo lỗi để tiếp tục.'
    : ''

  return (
    <div className="max-w-6xl">
      <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">Công suất tiếp nhận</h1>
      <p className="mt-1 text-base text-gray-500">Số lượt tiêm tối đa mỗi ngày và giờ mở cửa của một cơ sở.</p>

      {facilities.length === 1 && (
        <p className="mt-4 text-base text-gray-700">
          Cơ sở: <span className="font-semibold text-gray-900">{facilityName}</span>
        </p>
      )}
      {facilities.length > 1 && (
        <div className="mt-4">
          <label htmlFor="cap-facility" className="block text-base font-medium text-gray-900">Cơ sở</label>
          <select
            id="cap-facility"
            value={facilityId ?? ''}
            onChange={(e) => {
              setFacilityId(Number(e.target.value))
              // Do not carry a half-typed value over to another facility.
              setMaxSlots('')
              setEffectiveFrom('')
              setSlotsTouched(false)
              setDateTouched(false)
              setNotice('')
              setSubmitError('')
            }}
            className={control}
          >
            {facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
      )}

      <p
        ref={noticeRef}
        tabIndex={-1}
        className={notice ? 'mt-6 flex items-start gap-2 rounded-xl border border-success-line bg-success-soft px-4 py-3 text-base font-medium text-success focus:outline-none' : 'sr-only'}
      >
        {notice && <CheckCircle2 size={20} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />}
        {notice}
      </p>

      {error && (
        <div className="mt-6">
          <ErrorBanner message={error} onRetry={() => setReloadKey((k) => k + 1)} />
        </div>
      )}

      {facilitiesLoaded && facilities.length === 0 && !error && (
        <div className="mt-6">
          <EmptyState title="Chưa có cơ sở nào đang hoạt động." hint="Cần có ít nhất một cơ sở hoạt động để cấu hình công suất." />
        </div>
      )}

      {facilities.length > 0 && (
        <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          {/* The timeline is hidden while the current configuration is unknown: showing "none yet" would be false. */}
          {loading ? (
            <div>
              <LoadingState label="Đang tải cấu hình công suất…" rows={1} />
            </div>
          ) : (
            !error && (
              <section aria-labelledby="cap-history" className={card}>
                <h2 id="cap-history" className="text-lg font-semibold text-gray-900">
                  {timelineEntries.length > 1 ? 'Các mốc cấu hình' : 'Công suất hiện tại'}
                </h2>
                {timelineEntries.length > 1 && <p className="mt-0.5 text-sm text-gray-700">Mới nhất ở trên cùng.</p>}
                <div className="mt-4">
                  <CapacityTimeline entries={timelineEntries} currentId={current?.id} />
                </div>
              </section>
            )
          )}

          <form
            onSubmit={(e) => { e.preventDefault(); void handleSubmit() }}
            noValidate
            aria-labelledby="cap-add"
            className={card}
          >
            <h2 id="cap-add" className="text-lg font-semibold text-gray-900">Thêm cấu hình mới</h2>
            <p className="mt-0.5 text-sm text-gray-700">
              Mỗi lần lưu thêm một mốc mới vào lịch sử và không xóa được. Có thể chọn ngày áp dụng trong tương lai.
            </p>

            <div className="mt-4 space-y-5">
              <div>
                <label htmlFor="cap-slots" className="block text-base font-medium text-gray-900">
                  Số lượt tiêm tối đa mỗi ngày <span className="font-normal text-gray-700">(bắt buộc)</span>
                </label>
                <p id="cap-slots-hint" className="mt-0.5 text-sm text-gray-700">Ví dụ: 100 lượt mỗi ngày.</p>
                <input
                  id="cap-slots"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={maxSlots}
                  onChange={(e) => setMaxSlots(e.target.value)}
                  onBlur={() => setSlotsTouched(true)}
                  aria-required="true"
                  aria-invalid={slotsError ? true : undefined}
                  aria-describedby={`cap-slots-hint${slotsError ? ' cap-slots-error' : ''}`}
                  autoComplete="off"
                  className={control}
                />
                <FieldError id="cap-slots-error" message={slotsError} />
              </div>

              <div>
                <label htmlFor="cap-from" className="block text-base font-medium text-gray-900">
                  Áp dụng từ ngày <span className="font-normal text-gray-700">(bắt buộc)</span>
                </label>
                <p id="cap-from-hint" className="mt-0.5 text-sm text-gray-700">Chọn ngày trên lịch.</p>
                <input
                  id="cap-from"
                  type="date"
                  lang="vi"
                  value={effectiveFrom}
                  onChange={(e) => setEffectiveFrom(e.target.value)}
                  onBlur={() => setDateTouched(true)}
                  aria-required="true"
                  aria-invalid={dateError ? true : undefined}
                  aria-describedby={`cap-from-hint${effectiveFrom ? ' cap-from-echo' : ''}${dateError ? ' cap-from-error' : ''}`}
                  className={control}
                />
                {effectiveFrom && (
                  <p id="cap-from-echo" className="mt-2 text-sm text-gray-700">
                    Đã chọn: <span className="font-semibold text-gray-900">{formatDateVN(effectiveFrom)}</span>
                  </p>
                )}
                <FieldError id="cap-from-error" message={dateError} />
                {pastDate && (
                  <p className="mt-2 flex items-start gap-2 text-sm text-gray-700">
                    <Info size={16} strokeWidth={1.75} className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
                    Ngày này đã qua nên cấu hình có hiệu lực ngay khi lưu.
                  </p>
                )}
              </div>
            </div>

            {canSubmit && (
              <p className="mt-5 rounded-lg bg-gray-100 px-3 py-2.5 text-base text-gray-900">
                Sẽ áp dụng <strong className="font-semibold">{maxSlots} lượt tiêm mỗi ngày</strong> từ ngày{' '}
                <strong className="font-semibold">{formatDateVN(effectiveFrom)}</strong>. Mốc này không xóa được.
              </p>
            )}

            {submitError && (
              <div ref={submitErrorRef} tabIndex={-1} className="mt-4 focus:outline-none">
                {/* A 409 means "reload the latest configuration"; other errors are fixed by pressing Save again. */}
                <ErrorBanner message={submitError} onRetry={conflict ? () => setReloadKey((k) => k + 1) : undefined} />
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-end gap-x-4 gap-y-2 border-t border-gray-200 pt-5">
            <p id="cap-submit-hint" className="min-h-5 flex-1 text-sm text-gray-700">{hint}</p>
            <button
              type="submit"
              aria-disabled={!canSubmit || submitting}
              aria-describedby="cap-submit-hint"
              className={`inline-flex min-h-12 items-center justify-center rounded-lg px-6 text-base font-semibold ${
                !canSubmit || submitting ? 'bg-gray-200 text-gray-700 hover:bg-gray-300' : 'bg-primary-600 text-white hover:bg-primary-700'
              }`}
            >
              {submitting ? 'Đang lưu…' : 'Lưu cấu hình'}
            </button>
            </div>
          </form>
        </div>
      )}

      {selectedFacility && (
        <FacilityHoursForm
          key={selectedFacility.id}
          facility={selectedFacility}
          onSaved={(u) => setFacilities((all) => all.map((f) => (f.id === u.id ? { ...f, openingHours: u.openingHours } : f)))}
        />
      )}
    </div>
  )
}
