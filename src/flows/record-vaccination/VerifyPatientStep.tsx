import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getTodayAppointments } from '@/lib/api/appointments'
import type { AppointmentSummary } from '@/lib/types/appointment'
import { formatDateVN } from '@/lib/utils/dateUtils'
import StatusBadge from '@/components/domain/StatusBadge'
import { useRecordFlow } from './recordFlowStorage'
import LoadingState from '@/components/ui/LoadingState'

export default function VerifyPatientStep({ appointmentId }: { appointmentId: number }) {
  const navigate = useNavigate()
  const { setAppointment, setStep } = useRecordFlow()
  const [appointment, setLocalAppointment] = useState<AppointmentSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!appointmentId) {
      navigate('/staff/queue', { replace: true })
      return
    }
    getTodayAppointments()
      .then((list) => {
        const found = list.find((a) => a.id === appointmentId)
        if (!found) {
          setError('Không tìm thấy lịch hẹn này trong danh sách hôm nay — có thể đã được xử lý.')
        } else {
          setLocalAppointment(found)
        }
      })
      .catch(() => setError('Không thể tải thông tin lịch hẹn. Vui lòng thử lại.'))
      .finally(() => setLoading(false))
  }, [appointmentId, navigate])

  function handleConfirm() {
    if (!appointment) return
    setAppointment(appointment)
    setStep(2)
  }

  return (
    <div className="max-w-lg">
      <p className="text-sm font-semibold text-primary-600">Bước 1/3</p>
      <h1 className="mt-1 text-2xl font-bold text-gray-900">Xác minh bệnh nhân</h1>

      {loading && (
        <div className="mt-5 space-y-3">
          <LoadingState />
        </div>
      )}

      {error && (
        <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {error}
          <button
            onClick={() => navigate('/staff/queue')}
            className="mt-2 block font-medium text-primary-600 hover:underline"
          >
            ← Về danh sách hôm nay
          </button>
        </div>
      )}

      {!loading && !error && appointment && (
        <>
          <div className="mt-5 rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <span className="font-mono text-xs uppercase tracking-widest text-gray-500">
                APPOINTMENT #{appointment.id}
              </span>
              <StatusBadge status={appointment.status} />
            </div>
            <p className="mt-3 text-lg font-bold text-gray-900">{appointment.vaccineName}</p>
            <p className="mt-1 text-sm text-gray-500">
              {appointment.facilityName} · Ngày hẹn {formatDateVN(appointment.preferredDate)}
            </p>
          </div>

          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-700">
            Vui lòng đối chiếu thông tin bệnh nhân trực tiếp (CMND/CCCD, tên) trước khi xác nhận — hệ thống hiện chưa
            trả về tên công dân ở danh sách hôm nay.
          </div>

          <div className="mt-6 flex gap-3">
            <button
              onClick={() => navigate('/staff/queue')}
              className="flex-1 rounded-xl border border-gray-300 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              ← Quay lại
            </button>
            <button
              onClick={handleConfirm}
              className="flex-1 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700"
            >
              Xác nhận đúng bệnh nhân →
            </button>
          </div>
        </>
      )}
    </div>
  )
}
