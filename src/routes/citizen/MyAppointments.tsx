import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarPlus, ChevronDown, ChevronUp, TriangleAlert } from 'lucide-react'
import { getMyAppointments, getAppointmentHistory, cancelAppointment } from '@/lib/api/appointments'
import type { AppointmentSummary, AppointmentStatusHistory } from '@/lib/types/appointment'
import { formatDateVN } from '@/lib/utils/dateUtils'
import { apiErrorMessage } from '@/lib/utils/errorMessages'
import { todayLocal } from '@/lib/utils/validators'
import StatusBadge from '@/components/domain/StatusBadge'
import StatusHistoryTimeline from '@/components/domain/StatusHistoryTimeline'
import EmptyState from '@/components/ui/EmptyState'
import ErrorBanner from '@/components/ui/ErrorBanner'
import FieldError from '@/components/ui/FieldError'
import LoadingState from '@/components/ui/LoadingState'

const primaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700'
const dangerBtn =
  'inline-flex min-h-12 items-center justify-center rounded-lg bg-danger px-5 text-base font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500'
const secondaryBtn =
  'inline-flex min-h-12 items-center justify-center rounded-lg border border-gray-400 bg-white px-5 text-base font-semibold text-gray-700 hover:bg-gray-100'
const textBtn = 'inline-flex min-h-11 items-center gap-1.5 text-base font-semibold hover:underline'

/** dd/mm big, year small — the "dose row" date column (DESIGN.md §6). */
function DateColumn({ dateStr }: { dateStr: string }) {
  const [dd, mm, yyyy] = formatDateVN(dateStr).split('/')
  return (
    <time dateTime={dateStr.slice(0, 10)} className="block">
      <span className="block text-2xl font-bold leading-none text-gray-900">{dd}/{mm}</span>
      <span className="mt-1 block text-sm text-gray-500">{yyyy}</span>
    </time>
  )
}

export default function MyAppointments() {
  const [appointments, setAppointments] = useState<AppointmentSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [history, setHistory] = useState<AppointmentStatusHistory[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)

  const [cancelingId, setCancelingId] = useState<number | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelSubmitting, setCancelSubmitting] = useState(false)
  const [cancelError, setCancelError] = useState('')
  const reasonRef = useRef<HTMLTextAreaElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const latestHistoryId = useRef<number | null>(null)
  const [historyError, setHistoryError] = useState(false)
  const [notice, setNotice] = useState('')

  function load(keepList = false) {
    if (!keepList) setLoading(true)
    setError('')
    getMyAppointments()
      .then(setAppointments)
      .catch(() => setError('Không tải được lịch hẹn. Kiểm tra kết nối mạng rồi thử lại.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    document.title = 'Lịch hẹn của tôi – Sổ Tiêm Chủng'
    load()
  }, [])

  // Open the cancel form → focus the reason box.
  useEffect(() => {
    if (cancelingId !== null) reasonRef.current?.focus()
  }, [cancelingId])

  async function toggleHistory(id: number) {
    if (expandedId === id) {
      setExpandedId(null)
      return
    }
    setCancelingId(null)
    setExpandedId(id)
    setHistoryLoading(true)
    setHistoryError(false)
    latestHistoryId.current = id
    try {
      const h = await getAppointmentHistory(id)
      if (latestHistoryId.current !== id) return // user already opened another card
      setHistory(h)
    } catch {
      if (latestHistoryId.current !== id) return
      setHistory([])
      setHistoryError(true)
    } finally {
      if (latestHistoryId.current === id) setHistoryLoading(false)
    }
  }

  async function handleCancel(id: number) {
    if (!cancelReason.trim()) return
    setCancelSubmitting(true)
    setCancelError('')
    try {
      await cancelAppointment(id, cancelReason.trim())
      const done = appointments.find((x) => x.id === id)
      setCancelingId(null)
      setCancelReason('')
      setNotice(`Đã hủy lịch hẹn${done ? ` ${done.vaccineName} ngày ${formatDateVN(done.preferredDate)}` : ''}.`)
      load(true)
      headingRef.current?.focus()
    } catch (err: unknown) {
      setCancelError(apiErrorMessage(err))
    } finally {
      setCancelSubmitting(false)
    }
  }

  // Waiting appointments first (nearest date on top), then the history (newest first).
  const upcoming = appointments.filter((a) => a.status === 'SCHEDULED').sort((a, b) => a.preferredDate.localeCompare(b.preferredDate))
  const past = appointments.filter((a) => a.status !== 'SCHEDULED').sort((a, b) => b.preferredDate.localeCompare(a.preferredDate))
  const sorted = [...upcoming, ...past]
  const today = todayLocal()
  const groups = [
    { key: 'upcoming', title: 'Sắp tới', list: upcoming },
    { key: 'past', title: 'Đã tiêm và đã hủy', list: past },
  ].filter((g) => g.list.length > 0)

  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold text-gray-900 focus:outline-none lg:text-3xl">Lịch hẹn của tôi</h1>
          <p className="mt-1 text-base text-gray-500">Xem trạng thái và hủy lịch hẹn đang chờ.</p>
        </div>
        {!loading && !error && sorted.length > 0 && (
          <Link to="/citizen/vaccines" className={`${primaryBtn} w-full sm:w-auto`}>
            <CalendarPlus size={20} strokeWidth={1.75} aria-hidden="true" />
            Đặt lịch tiêm
          </Link>
        )}
      </div>

      <p role="status" className={notice ? 'mt-4 rounded-lg border border-success-line bg-success-soft px-4 py-3 text-base font-medium text-success' : 'sr-only'}>
        {notice}
      </p>

      <div className="mt-6">
        {loading && <LoadingState label="Đang tải lịch hẹn…" rows={3} />}

        {error && <ErrorBanner message={error} onRetry={load} />}

        {!loading && !error && sorted.length === 0 && (
          <div>
            <EmptyState title="Bạn chưa có lịch hẹn nào." hint="Chọn vắc xin để đặt lịch tiêm đầu tiên." />
            <Link to="/citizen/vaccines" className={`${primaryBtn} mt-4 w-full sm:w-auto`}>
              <CalendarPlus size={20} strokeWidth={1.75} aria-hidden="true" />
              Đặt lịch tiêm
            </Link>
          </div>
        )}

        {!loading && !error && sorted.length > 0 && (
          <div className="space-y-8">
            {groups.map((g) => (
              <section key={g.key} aria-labelledby={`appt-group-${g.key}`}>
                <h2 id={`appt-group-${g.key}`} className="text-xl font-semibold text-gray-900">
                  {g.title} <span className="text-base font-normal text-gray-500">· {g.list.length}</span>
                </h2>
                <ul className="mt-3 space-y-3">
            {g.list.map((appt) => {
              const open = expandedId === appt.id
              const canceling = cancelingId === appt.id
              return (
                <li key={appt.id} className={`rounded-xl border border-gray-200 bg-white p-4 ${g.key === 'past' ? 'lg:py-3' : 'lg:p-6'}`}>
                  {/* Mobile: date + badge on one row, details below. Desktop: date | details | badge. */}
                  <div className="grid grid-cols-[1fr_auto] items-start gap-x-4 gap-y-2 sm:grid-cols-[6rem_1fr_auto]">
                    <DateColumn dateStr={appt.preferredDate} />
                    <div className="col-span-2 row-start-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:row-start-1">
                      <p className="text-lg font-semibold text-gray-900">{appt.vaccineName}</p>
                      <p className="mt-0.5 text-base text-gray-500">{appt.facilityName}</p>
                    </div>
                    <StatusBadge status={appt.status} className="sm:col-start-3 sm:row-start-1" />
                  </div>

                  {appt.status === 'SCHEDULED' && appt.preferredDate.slice(0, 10) < today && (
                    <p className="mt-3 flex items-start gap-2 rounded-lg border border-warning-line bg-warning-soft px-3 py-2 text-base text-warning">
                      <TriangleAlert size={20} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
                      Đã quá ngày hẹn. Bạn có thể hủy lịch này rồi đặt lịch mới.
                    </p>
                  )}

                  <div className={`flex flex-wrap gap-x-6 border-t border-gray-200 pt-1 ${g.key === 'past' ? 'mt-2' : 'mt-3 pt-2'}`}>
                    <button
                      type="button"
                      onClick={() => toggleHistory(appt.id)}
                      aria-expanded={open}
                      aria-controls={`appt-history-${appt.id}`}
                      aria-label={`Lịch sử trạng thái – ${appt.vaccineName} ngày ${formatDateVN(appt.preferredDate)}`}
                      className={`${textBtn} text-primary-600`}
                    >
                      {open ? <ChevronUp size={18} strokeWidth={1.75} aria-hidden="true" /> : <ChevronDown size={18} strokeWidth={1.75} aria-hidden="true" />}
                      {open ? 'Ẩn lịch sử' : 'Xem lịch sử trạng thái'}
                    </button>
                    {appt.status === 'SCHEDULED' && !canceling && (
                      <button
                        type="button"
                        onClick={() => { setExpandedId(null); setCancelingId(appt.id); setCancelReason(''); setCancelError('') }}
                        id={`appt-cancel-btn-${appt.id}`}
                        aria-label={`Hủy lịch hẹn ${appt.vaccineName} ngày ${formatDateVN(appt.preferredDate)}`}
                        className={`${textBtn} ml-auto rounded-lg border border-danger-line px-4 text-danger`}
                      >
                        Hủy lịch hẹn
                      </button>
                    )}
                  </div>

                  {open && (
                    <div id={`appt-history-${appt.id}`} className="mt-3">
                      {historyLoading ? (
                        <LoadingState label="Đang tải lịch sử…" rows={1} />
                      ) : historyError ? (
                        <ErrorBanner message="Không tải được lịch sử trạng thái." onRetry={() => { setExpandedId(null); void toggleHistory(appt.id) }} />
                      ) : (
                        <StatusHistoryTimeline history={history} />
                      )}
                    </div>
                  )}

                  {canceling && (
                    <div role="group" aria-labelledby={`cancel-title-${appt.id}`} className="mt-4 rounded-xl border border-danger-line bg-white p-4">
                      <h2 id={`cancel-title-${appt.id}`} className="text-lg font-semibold text-danger">Hủy lịch hẹn này?</h2>
                      <p className="mt-1 text-base text-gray-700">
                        Lịch tiêm {appt.vaccineName} ngày {formatDateVN(appt.preferredDate)} sẽ bị hủy và không thể khôi phục.
                        Bạn có thể đặt lịch mới sau đó.
                      </p>
                      <label htmlFor={`cancel-reason-${appt.id}`} className="mt-3 block text-base font-medium text-gray-900">
                        Lý do hủy (bắt buộc)
                      </label>
                      <textarea
                        id={`cancel-reason-${appt.id}`}
                        ref={reasonRef}
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        rows={2}
                        aria-required="true"
                        aria-describedby={`cancel-hint-${appt.id}${cancelError ? ` cancel-error-${appt.id}` : ''}`}
                        aria-invalid={cancelError ? true : undefined}
                        className="mt-1.5 w-full rounded-lg border border-gray-400 bg-white px-4 py-2.5 text-base placeholder:text-gray-500"
                        placeholder="Ví dụ: bận việc đột xuất, muốn đổi ngày khác"
                      />
                      <FieldError id={`cancel-error-${appt.id}`} message={cancelError} />
                      <p id={`cancel-hint-${appt.id}`} role="status" className="mt-1.5 text-sm text-gray-500">
                        {!cancelReason.trim() && !cancelSubmitting ? 'Nhập lý do để bật nút hủy.' : ''}
                      </p>
                      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setCancelingId(null)
                            setCancelReason('')
                            // The "Hủy lịch hẹn" button comes back on the next render: return focus to it.
                            setTimeout(() => document.getElementById(`appt-cancel-btn-${appt.id}`)?.focus(), 0)
                          }}
                          className={secondaryBtn}
                        >
                          Giữ lại lịch hẹn
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancel(appt.id)}
                          disabled={!cancelReason.trim() || cancelSubmitting}
                          aria-describedby={`cancel-hint-${appt.id}`}
                          className={dangerBtn}
                        >
                          {cancelSubmitting ? 'Đang hủy…' : 'Xác nhận hủy lịch'}
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
