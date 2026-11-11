import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarPlus, CheckCircle2, Clock, MessageCircle, Syringe, type LucideIcon } from 'lucide-react'
import { getRecommendations, type RecommendationItem } from '@/lib/api/advisor'
import { getMyAppointments } from '@/lib/api/appointments'
import type { AppointmentSummary } from '@/lib/types/appointment'
import { formatDateVN } from '@/lib/utils/dateUtils'
import StatusBadge, { Badge, type Tone } from '@/components/domain/StatusBadge'
import EmptyState from '@/components/ui/EmptyState'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'

type RecStatus = RecommendationItem['status']

// Each state has its own icon + text, not just a colour.
const REC_STATUS: Record<RecStatus, { label: string; Icon: LucideIcon; tone: Tone }> = {
  PENDING:          { label: 'Chờ tiêm mũi đầu tiên',   Icon: Syringe,      tone: 'neutral' },
  INTERVAL_NOT_MET: { label: 'Đang chờ đủ khoảng cách', Icon: Clock,        tone: 'warning' },
  SERIES_COMPLETED: { label: 'Đã hoàn thành phác đồ',   Icon: CheckCircle2, tone: 'success' },
}

const primaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700'
const secondaryBtn =
  'inline-flex min-h-12 items-center justify-center rounded-lg border border-gray-400 bg-white px-5 text-base font-semibold text-gray-700 hover:bg-gray-100'
const card =
  'flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between lg:p-6'

export default function Home() {
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([])
  const [appointments, setAppointments] = useState<AppointmentSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    setLoading(true)
    setFailed(false)
    Promise.all([getRecommendations(), getMyAppointments()])
      .then(([recs, appts]) => {
        setRecommendations(recs)
        setAppointments(appts)
      })
      // Show an error with a retry instead of rendering misleading empty sections.
      .catch(() => setFailed(true))
      .finally(() => setLoading(false))
  }, [reloadKey])

  const upcoming = appointments
    .filter((a) => a.status === 'SCHEDULED')
    .sort((a, b) => a.preferredDate.localeCompare(b.preferredDate))

  const inProgress = recommendations.filter((r) => r.status !== 'SERIES_COMPLETED')
  const completed  = recommendations.filter((r) => r.status === 'SERIES_COMPLETED')

  return (
    <div className="space-y-8">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">Xin chào!</h1>
        <p className="mt-1 text-base text-gray-500">Theo dõi lịch tiêm và phác đồ của bạn tại đây.</p>
      </div>

      {/* Quick actions */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link to="/citizen/vaccines" className={primaryBtn}>
          <CalendarPlus size={20} strokeWidth={1.75} aria-hidden="true" />
          Đặt lịch tiêm
        </Link>
        <Link to="/citizen/appointments" className={secondaryBtn}>
          Lịch hẹn của tôi
        </Link>
      </div>

      {failed && (
        <ErrorBanner
          message="Không tải được lịch hẹn và phác đồ của bạn. Kiểm tra kết nối mạng rồi thử lại."
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      )}

      {/* Upcoming appointments */}
      {!failed && (
        <section aria-labelledby="home-upcoming">
          <h2 id="home-upcoming" className="mb-3 text-xl font-semibold text-gray-900">Lịch hẹn sắp tới</h2>

          {loading ? (
            <LoadingState label="Đang tải lịch hẹn…" rows={1} />
          ) : upcoming.length === 0 ? (
            <EmptyState title="Chưa có lịch hẹn nào." hint="Chọn vắc xin để đặt lịch tiêm." />
          ) : (
            <ul className="space-y-3">
              {upcoming.map((appt) => (
                <li key={appt.id} className={card}>
                  <div>
                    <p className="text-lg font-semibold text-gray-900">{formatDateVN(appt.preferredDate)}</p>
                    <p className="mt-1 text-lg font-semibold text-gray-900">{appt.vaccineName}</p>
                    <p className="text-base text-gray-500">{appt.facilityName}</p>
                  </div>
                  <StatusBadge status={appt.status} className="self-start sm:self-auto" />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* In-progress vaccines */}
      {!failed && (
        <section aria-labelledby="home-progress">
          <h2 id="home-progress" className="mb-3 text-xl font-semibold text-gray-900">Phác đồ đang dở</h2>

          {loading ? (
            <LoadingState label="Đang tải phác đồ…" rows={1} />
          ) : inProgress.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 px-5 py-8 text-center">
              <p className="text-base text-gray-500">Không có phác đồ nào đang dở.</p>
              <Link
                to="/citizen/vaccines"
                className="mt-2 inline-flex min-h-11 items-center font-semibold text-primary-600 hover:underline"
              >
                Xem danh sách vắc xin
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {inProgress.map((rec) => {
                const { label, Icon, tone } = REC_STATUS[rec.status]
                return (
                  <li key={rec.vaccineId} className={card}>
                    <div>
                      <p className="text-lg font-semibold text-gray-900">{rec.vaccineName}</p>
                      <Badge label={label} tone={tone} Icon={Icon} className="mt-2" />
                      {rec.status === 'INTERVAL_NOT_MET' && rec.earliestDate && (
                        <p className="mt-2 text-lg font-semibold text-gray-900">
                          Sớm nhất: {formatDateVN(rec.earliestDate)}
                        </p>
                      )}
                      {rec.nextDoseNumber && (
                        <p className="mt-1 text-base text-gray-500">Mũi tiếp theo: mũi {rec.nextDoseNumber}</p>
                      )}
                    </div>

                    {rec.status !== 'INTERVAL_NOT_MET' && (
                      <Link
                        to={`/citizen/book?vaccineId=${rec.vaccineId}`}
                        aria-label={`Đặt lịch tiêm ${rec.vaccineName}`}
                        className={`${primaryBtn} sm:shrink-0`}
                      >
                        Đặt lịch
                      </Link>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}

      {/* Completed vaccines */}
      {!failed && completed.length > 0 && (
        <section aria-labelledby="home-done">
          <h2 id="home-done" className="mb-3 text-xl font-semibold text-gray-900">Phác đồ hoàn thành</h2>
          <ul className="space-y-3">
            {completed.map((rec) => (
              <li
                key={rec.vaccineId}
                className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4"
              >
                <p className="text-lg font-semibold text-gray-900">{rec.vaccineName}</p>
                <Badge label="Hoàn thành" tone="success" Icon={CheckCircle2} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Advisor link — a quiet card, so it does not compete with medical data */}
      <section className="rounded-xl border border-gray-200 bg-white p-4 lg:p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
          <MessageCircle size={22} strokeWidth={1.75} className="text-primary-600" aria-hidden="true" />
          Tư vấn AI
        </h2>
        <p className="mt-1 text-base text-gray-500">Có câu hỏi về lịch tiêm? Hỏi trợ lý AI của chúng tôi.</p>
        <Link to="/citizen/advisor" className={`${secondaryBtn} mt-3`}>
          Bắt đầu tư vấn
        </Link>
      </section>
    </div>
  )
}
