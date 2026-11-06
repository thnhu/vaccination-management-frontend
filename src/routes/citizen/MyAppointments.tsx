import { useEffect, useState } from 'react'
import { getMyAppointments, getAppointmentHistory, cancelAppointment } from '@/lib/api/appointments'
import type { AppointmentSummary, AppointmentStatusHistory } from '@/lib/types/appointment'
import { formatDateVN } from '@/lib/utils/dateUtils'
import { getErrorMessage } from '@/lib/utils/errorMessages'
import StatusBadge from '@/components/domain/StatusBadge'
import StatusHistoryTimeline from '@/components/domain/StatusHistoryTimeline'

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

  function load() {
    setLoading(true)
    getMyAppointments()
      .then(setAppointments)
      .catch(() => setError('Không thể tải lịch hẹn. Vui lòng thử lại.'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  async function toggleHistory(id: number) {
    if (expandedId === id) {
      setExpandedId(null)
      return
    }
    setExpandedId(id)
    setHistoryLoading(true)
    try {
      const h = await getAppointmentHistory(id)
      setHistory(h)
    } catch {
      setHistory([])
    } finally {
      setHistoryLoading(false)
    }
  }

  async function handleCancel(id: number) {
    if (!cancelReason.trim()) return
    setCancelSubmitting(true)
    setCancelError('')
    try {
      await cancelAppointment(id, cancelReason.trim())
      setCancelingId(null)
      setCancelReason('')
      load()
    } catch (err: unknown) {
      const code = (err as { response?: { data?: { code?: number } } })?.response?.data?.code ?? 9999
      setCancelError(getErrorMessage(code))
    } finally {
      setCancelSubmitting(false)
    }
  }

  const sorted = [...appointments].sort((a, b) => b.preferredDate.localeCompare(a.preferredDate))

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Lịch hẹn của tôi</h1>
      <p className="mt-1 text-sm text-gray-500">Xem trạng thái và hủy lịch hẹn đang chờ.</p>

      {loading && (
        <div className="mt-5 space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-gray-100" />)}
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</div>
      )}

      {!loading && !error && (
        <div className="mt-5 space-y-3">
          {sorted.map((appt) => (
            <div key={appt.id} className="rounded-xl border border-gray-200 bg-white p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-gray-900">{appt.vaccineName}</p>
                  <p className="mt-0.5 text-sm text-gray-500">
                    {appt.facilityName} · {formatDateVN(appt.preferredDate)}
                  </p>
                </div>
                <StatusBadge status={appt.status} />
              </div>

              <div className="mt-3 flex gap-4 text-sm">
                <button onClick={() => toggleHistory(appt.id)} className="font-medium text-primary-600 hover:underline">
                  {expandedId === appt.id ? 'Ẩn lịch sử' : 'Xem lịch sử trạng thái'}
                </button>
                {appt.status === 'SCHEDULED' && (
                  <button
                    onClick={() => { setCancelingId(appt.id); setCancelError('') }}
                    className="font-medium text-red-600 hover:underline"
                  >
                    Hủy lịch hẹn
                  </button>
                )}
              </div>

              {expandedId === appt.id && (
                <div className="mt-4">
                  {historyLoading ? (
                    <div className="h-24 animate-pulse rounded-xl bg-gray-100" />
                  ) : (
                    <StatusHistoryTimeline history={history} />
                  )}
                </div>
              )}

              {cancelingId === appt.id && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                  <label className="block text-sm font-semibold text-red-800">Lý do hủy (bắt buộc)</label>
                  <textarea
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    rows={2}
                    className="mt-1.5 w-full rounded-xl border border-red-200 px-4 py-2.5 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
                    placeholder="VD: Bận việc đột xuất, muốn đổi ngày khác"
                  />
                  {cancelError && <p className="mt-2 text-sm text-red-700">{cancelError}</p>}
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => { setCancelingId(null); setCancelReason('') }}
                      className="flex-1 rounded-xl border border-gray-300 bg-white py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      Đóng
                    </button>
                    <button
                      onClick={() => handleCancel(appt.id)}
                      disabled={!cancelReason.trim() || cancelSubmitting}
                      className="flex-1 rounded-xl bg-red-600 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-40"
                    >
                      {cancelSubmitting ? 'Đang hủy...' : 'Xác nhận hủy lịch'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {sorted.length === 0 && (
            <p className="py-10 text-center text-sm text-gray-400">Bạn chưa có lịch hẹn nào.</p>
          )}
        </div>
      )}
    </div>
  )
}
