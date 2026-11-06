import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getTodayAppointments } from '@/lib/api/appointments'
import type { AppointmentSummary } from '@/lib/types/appointment'
import { formatDateVN } from '@/lib/utils/dateUtils'
import StatusBadge from '@/components/domain/StatusBadge'

export default function TodayQueue() {
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState<AppointmentSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    getTodayAppointments()
      .then(setAppointments)
      .catch(() => setError('Không thể tải danh sách hôm nay. Vui lòng thử lại.'))
      .finally(() => setLoading(false))
  }, [])

  const scheduled = appointments.filter((a) => a.status === 'SCHEDULED')
  const filtered = search
    ? scheduled.filter((a) => a.vaccineName.toLowerCase().includes(search.toLowerCase()))
    : scheduled

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Danh sách hẹn hôm nay</h1>
      <p className="mt-1 text-sm text-gray-500">
        Chỉ hiển thị lịch hẹn đang <span className="font-semibold">SCHEDULED</span>. Nhấn vào một hàng để bắt đầu ghi nhận tiêm.
      </p>

      <div className="mt-5 flex items-center justify-between gap-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo tên vaccine..."
          className="w-full max-w-xs rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
        />
        {!loading && !error && (
          <p className="shrink-0 text-sm text-gray-500">
            <span className="font-semibold text-gray-900">{filtered.length}</span> lịch hẹn chờ tiêm
          </p>
        )}
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-gray-200 bg-white">
        {loading && (
          <div className="divide-y divide-gray-100">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse bg-gray-50" />
            ))}
          </div>
        )}

        {error && <div className="px-5 py-4 text-sm text-red-700">{error}</div>}

        {!loading && !error && (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-gray-400">
              <tr>
                <th className="px-5 py-3 font-semibold">Bệnh nhân</th>
                <th className="px-5 py-3 font-semibold">Vaccine</th>
                <th className="px-5 py-3 font-semibold">Ngày hẹn</th>
                <th className="px-5 py-3 font-semibold">Trạng thái</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((a) => (
                <tr
                  key={a.id}
                  onClick={() => navigate(`/staff/record?appointmentId=${a.id}`)}
                  className="cursor-pointer hover:bg-gray-50"
                >
                  <td className="px-5 py-3.5 font-medium text-gray-900">#{a.id}</td>
                  <td className="px-5 py-3.5 text-gray-700">{a.vaccineName}</td>
                  <td className="px-5 py-3.5 text-gray-500">{formatDateVN(a.preferredDate)}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={a.status} /></td>
                  <td className="px-5 py-3.5 text-right text-gray-400">›</td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-gray-400">
                    {search ? 'Không tìm thấy lịch hẹn phù hợp.' : 'Không còn lịch hẹn nào chờ tiêm hôm nay.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
