import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Search } from 'lucide-react'
import { getTodayAppointments } from '@/lib/api/appointments'
import type { AppointmentSummary } from '@/lib/types/appointment'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'

const actionLink =
  'inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-base font-semibold text-primary-600 hover:bg-primary-50 hover:underline'

export default function TodayQueue() {
  const [appointments, setAppointments] = useState<AppointmentSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    document.title = 'Danh sách hẹn hôm nay – Sổ Tiêm Chủng'
  }, [])

  useEffect(() => {
    setLoading(true)
    setError('')
    getTodayAppointments()
      .then(setAppointments)
      .catch(() => setError('Không tải được danh sách hôm nay. Kiểm tra kết nối mạng rồi thử lại.'))
      .finally(() => setLoading(false))
  }, [reloadKey])

  const scheduled = appointments.filter((a) => a.status === 'SCHEDULED')
  const filtered = search
    ? scheduled.filter(
        (a) => a.vaccineName.toLowerCase().includes(search.toLowerCase()) || String(a.id).includes(search.trim()),
      )
    : scheduled

  const todayLabel = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric',
  })
  const recordHref = (a: AppointmentSummary) => `/staff/record?appointmentId=${a.id}`
  const recordLabel = (a: AppointmentSummary) => `Ghi nhận tiêm ${a.vaccineName}, lịch hẹn số ${a.id}`

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">Danh sách hẹn hôm nay</h1>
      <p className="mt-1 text-base text-gray-900">{todayLabel}</p>
      <p className="text-base text-gray-500">
        Chỉ hiển thị lịch hẹn đang chờ tiêm. Chọn “Ghi nhận tiêm” ở một lịch hẹn để bắt đầu.
      </p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-6">
        <div role="search" className="w-full sm:max-w-xs">
          <label htmlFor="queue-search" className="block text-base font-medium text-gray-900">
            Tìm theo vắc xin hoặc số lịch hẹn
          </label>
          <div className="relative mt-1.5">
            <Search
              size={18}
              strokeWidth={1.75}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              aria-hidden="true"
            />
            <input
              id="queue-search"
              ref={searchRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoComplete="off"
              className="min-h-11 w-full rounded-lg border border-gray-400 bg-white pl-10 pr-4 text-base"
            />
          </div>
        </div>
        <p role="status" className="shrink-0 pb-2.5 text-base text-gray-500">
          {!loading && !error && filtered.length > 0 && (
            <>
              <span className="font-semibold text-gray-900">{filtered.length}</span> lịch hẹn chờ tiêm
            </>
          )}
        </p>
      </div>

      <div className="mt-4">
        {loading && <LoadingState label="Đang tải danh sách…" rows={3} />}

        {error && <ErrorBanner message={error} onRetry={() => setReloadKey((k) => k + 1)} />}

        {!loading && !error && filtered.length === 0 && (
          <div className="rounded-xl border border-dashed border-gray-300 px-4 py-8 text-center">
            <p className="text-base font-semibold text-gray-700">
              {search ? 'Không tìm thấy lịch hẹn phù hợp.' : 'Hôm nay chưa có lịch hẹn nào đang chờ tiêm.'}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {search ? 'Kiểm tra lại tên vắc xin hoặc số lịch hẹn.' : 'Lịch hẹn mới sẽ xuất hiện ở đây khi có người đặt lịch cho hôm nay.'}
            </p>
            {search && (
              <button
                type="button"
                onClick={() => { setSearch(''); searchRef.current?.focus() }}
                className="mt-2 inline-flex min-h-11 items-center font-semibold text-primary-600 hover:underline"
              >
                Xóa tìm kiếm
              </button>
            )}
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <>
            {/* Desktop: table */}
            <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white md:block">
              <table className="w-full text-left text-base">
                <caption className="sr-only">Lịch hẹn đang chờ tiêm hôm nay</caption>
                <thead className="border-b border-gray-200 bg-gray-50 text-sm text-gray-700">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold">Lịch hẹn số</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Vắc xin</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Cơ sở</th>
                    <th scope="col" className="px-5 py-3 text-right font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filtered.map((a) => (
                    <tr key={a.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3 text-gray-700">{a.id}</td>
                      <th scope="row" className="px-5 py-3 text-lg font-semibold text-gray-900">{a.vaccineName}</th>
                      <td className="px-5 py-3 text-gray-700">{a.facilityName}</td>
                      <td className="px-3 py-1.5 text-right">
                        <Link to={recordHref(a)} aria-label={recordLabel(a)} className={actionLink}>
                          Ghi nhận tiêm
                          <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile: one card per appointment, no horizontal scrolling */}
            <ul className="space-y-3 md:hidden">
              {filtered.map((a) => (
                <li key={a.id} className="rounded-xl border border-gray-200 bg-white p-4">
                  <p className="text-lg font-semibold text-gray-900">{a.vaccineName}</p>
                  <p className="mt-1 text-base text-gray-500">
                    Lịch hẹn số {a.id} · {a.facilityName}
                  </p>
                  <Link
                    to={recordHref(a)}
                    aria-label={recordLabel(a)}
                    className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700"
                  >
                    Ghi nhận tiêm
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
