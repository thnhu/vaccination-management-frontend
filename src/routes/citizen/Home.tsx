import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getRecommendations, type RecommendationItem } from '@/lib/api/advisor'
import { getMyAppointments } from '@/lib/api/appointments'
import type { AppointmentSummary } from '@/lib/types/appointment'
import { formatDateVN } from '@/lib/utils/dateUtils'
import StatusBadge from '@/components/domain/StatusBadge'

const REC_STATUS_LABEL: Record<RecommendationItem['status'], string> = {
  PENDING:          'Chờ tiêm mũi đầu tiên',
  INTERVAL_NOT_MET: 'Đang chờ đủ khoảng cách',
  SERIES_COMPLETED: 'Đã hoàn thành phác đồ',
}

const REC_STATUS_COLOR: Record<RecommendationItem['status'], string> = {
  PENDING:          'text-blue-700 bg-blue-50 border-blue-200',
  INTERVAL_NOT_MET: 'text-amber-700 bg-amber-50 border-amber-200',
  SERIES_COMPLETED: 'text-green-700 bg-green-50 border-green-200',
}

export default function Home() {
  const navigate = useNavigate()
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([])
  const [appointments, setAppointments] = useState<AppointmentSummary[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getRecommendations(), getMyAppointments()])
      .then(([recs, appts]) => {
        setRecommendations(recs)
        setAppointments(appts)
      })
      .catch(() => {/* silently degrade — sections will be empty */})
      .finally(() => setLoading(false))
  }, [])

  const upcoming = appointments
    .filter((a) => a.status === 'SCHEDULED')
    .sort((a, b) => a.preferredDate.localeCompare(b.preferredDate))

  const inProgress = recommendations.filter((r) => r.status !== 'SERIES_COMPLETED')
  const completed  = recommendations.filter((r) => r.status === 'SERIES_COMPLETED')

  return (
    <div className="space-y-8">
      {/* Greeting */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-primary-600">Sổ tiêm chủng</p>
        <h1 className="mt-1 text-3xl font-bold text-gray-900">Xin chào!</h1>
        <p className="mt-1 text-sm text-gray-500">Theo dõi lịch tiêm và phác đồ của bạn tại đây.</p>
      </div>

      {/* Quick actions */}
      <div className="flex gap-3">
        <button
          onClick={() => navigate('/citizen/vaccines')}
          className="rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-700"
        >
          + Đặt lịch tiêm
        </button>
        <button
          onClick={() => navigate('/citizen/appointments')}
          className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
        >
          Lịch hẹn của tôi
        </button>
      </div>

      {/* Upcoming appointments */}
      {(loading || upcoming.length > 0) && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-gray-900">Lịch hẹn sắp tới</h2>

          {loading ? (
            <div className="space-y-2">
              {[1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-gray-100" />)}
            </div>
          ) : (
            <div className="space-y-2">
              {upcoming.map((appt) => (
                <div
                  key={appt.id}
                  className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-5 py-4"
                >
                  <div>
                    <p className="font-semibold text-gray-900">{appt.vaccineName}</p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {appt.facilityName} · {formatDateVN(appt.preferredDate)}
                    </p>
                  </div>
                  <StatusBadge status={appt.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* In-progress vaccines */}
      <section>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Phác đồ đang dở</h2>

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-gray-100" />)}
          </div>
        ) : inProgress.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 px-5 py-8 text-center">
            <p className="text-sm text-gray-500">Không có phác đồ nào đang dở.</p>
            <button
              onClick={() => navigate('/citizen/vaccines')}
              className="mt-3 text-sm font-medium text-primary-600 hover:underline"
            >
              Khám phá vaccine →
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {inProgress.map((rec) => (
              <div
                key={rec.vaccineId}
                className={`rounded-xl border px-5 py-4 ${REC_STATUS_COLOR[rec.status]}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <p className="font-semibold">{rec.vaccineName}</p>
                    <p className="mt-0.5 text-xs opacity-80">{REC_STATUS_LABEL[rec.status]}</p>
                    {rec.status === 'INTERVAL_NOT_MET' && rec.earliestDate && (
                      <p className="mt-1 text-xs font-medium">
                        Sớm nhất: {formatDateVN(rec.earliestDate)}
                      </p>
                    )}
                    {rec.nextDoseNumber && (
                      <p className="mt-0.5 text-xs opacity-70">
                        Mũi tiếp theo: #{rec.nextDoseNumber}
                      </p>
                    )}
                  </div>

                  {rec.status !== 'INTERVAL_NOT_MET' && (
                    <button
                      onClick={() => navigate(`/citizen/book?vaccineId=${rec.vaccineId}`)}
                      className="shrink-0 rounded-lg bg-white/70 px-3 py-1.5 text-xs font-semibold shadow-sm hover:bg-white"
                    >
                      Đặt lịch
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Completed vaccines */}
      {completed.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-gray-900">Phác đồ hoàn thành</h2>
          <div className="space-y-2">
            {completed.map((rec) => (
              <div
                key={rec.vaccineId}
                className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-5 py-3"
              >
                <p className="text-sm font-semibold text-green-800">{rec.vaccineName}</p>
                <span className="text-xs font-medium text-green-600">✓ Hoàn thành</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Advisor promo */}
      <div
        className="cursor-pointer rounded-xl border border-primary-200 bg-primary-50 px-5 py-4"
        onClick={() => navigate('/citizen/advisor')}
      >
        <p className="font-semibold text-primary-800">Tư vấn AI</p>
        <p className="mt-0.5 text-sm text-primary-600">
          Có câu hỏi về lịch tiêm? Hỏi trợ lý AI của chúng tôi.
        </p>
        <p className="mt-2 text-sm font-medium text-primary-700">Bắt đầu tư vấn →</p>
      </div>
    </div>
  )
}
