import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, IdCard } from 'lucide-react'
import { getTodayAppointments } from '@/lib/api/appointments'
import type { AppointmentSummary } from '@/lib/types/appointment'
import { formatDateVN } from '@/lib/utils/dateUtils'
import { GENDER_LABEL, dobWithAge } from '@/lib/utils/citizenIdentity'
import StatusBadge from '@/components/domain/StatusBadge'
import { useRecordFlow } from './recordFlowStorage'
import FlowLayout from './FlowLayout'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'

const primaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700'
const secondaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-gray-400 bg-white px-5 text-base font-semibold text-gray-700 hover:bg-gray-100'

export default function VerifyPatientStep({ appointmentId }: { appointmentId: number }) {
  const navigate = useNavigate()
  const { setAppointment, setStep } = useRecordFlow()
  const [appointment, setLocalAppointment] = useState<AppointmentSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryable, setRetryable] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [checked, setChecked] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    document.title = 'Ghi nhận tiêm – Bước 1: Xác minh bệnh nhân – Sổ Tiêm Chủng'
  }, [])

  useEffect(() => {
    if (!appointmentId) {
      navigate('/staff/queue', { replace: true })
      return
    }
    setLoading(true)
    setError('')
    getTodayAppointments()
      .then((list) => {
        const found = list.find((a) => a.id === appointmentId)
        if (!found) {
          setRetryable(false)
          setError('Không tìm thấy lịch hẹn này trong danh sách hôm nay. Có thể lịch hẹn đã được xử lý.')
        } else {
          setLocalAppointment(found)
        }
      })
      .catch(() => {
        setRetryable(true)
        setError('Không tải được thông tin lịch hẹn. Kiểm tra kết nối mạng rồi thử lại.')
      })
      .finally(() => setLoading(false))
  }, [appointmentId, navigate, reloadKey])

  // Entering a step: put screen-reader / keyboard focus on its heading.
  useEffect(() => {
    if (!loading) headingRef.current?.focus()
  }, [loading])

  function handleConfirm() {
    if (!appointment || !checked) return
    setAppointment(appointment)
    setStep(2)
  }

  return (
    <FlowLayout current={1}>
    <div className="max-w-3xl">
      <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold text-gray-900 focus:outline-none lg:text-3xl">
        Xác minh bệnh nhân
      </h1>

      {loading && (
        <div className="mt-5">
          <LoadingState label="Đang tải lịch hẹn…" rows={1} />
        </div>
      )}

      {error && (
        <div className="mt-5">
          <ErrorBanner message={error} onRetry={retryable ? () => setReloadKey((k) => k + 1) : undefined} />
          <button
            type="button"
            onClick={() => navigate('/staff/queue')}
            className="mt-3 inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary-600 hover:underline"
          >
            <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
            Về danh sách hôm nay
          </button>
        </div>
      )}

      {!loading && !error && appointment && (
        <>
          <section aria-label="Thông tin lịch hẹn" className="mt-5 rounded-xl border border-gray-200 bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="text-lg font-semibold text-gray-900">{appointment.vaccineName}</p>
              <StatusBadge status={appointment.status} />
            </div>
            <dl className="mt-3 space-y-1 text-base">
              {appointment.citizenName && (
                <div className="flex gap-2">
                  <dt className="text-gray-500">Họ và tên</dt>
                  <dd className="text-lg font-semibold text-gray-900">{appointment.citizenName}</dd>
                </div>
              )}
              {appointment.citizenDateOfBirth && (
                <div className="flex gap-2">
                  <dt className="text-gray-500">Ngày sinh</dt>
                  <dd className="font-semibold text-gray-900">{dobWithAge(appointment.citizenDateOfBirth)}</dd>
                </div>
              )}
              {appointment.citizenGender && (
                <div className="flex gap-2">
                  <dt className="text-gray-500">Giới tính</dt>
                  <dd className="font-medium text-gray-900">{GENDER_LABEL[appointment.citizenGender]}</dd>
                </div>
              )}
              {appointment.citizenPhone && (
                <div className="flex gap-2">
                  <dt className="text-gray-500">Số điện thoại</dt>
                  <dd className="font-medium text-gray-900">{appointment.citizenPhone}</dd>
                </div>
              )}
              <div className="flex gap-2">
                <dt className="text-gray-500">Lịch hẹn số</dt>
                <dd className="font-medium text-gray-900">{appointment.id}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-gray-500">Cơ sở</dt>
                <dd className="font-medium text-gray-900">{appointment.facilityName}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-gray-500">Ngày hẹn</dt>
                <dd className="font-medium text-gray-900">{formatDateVN(appointment.preferredDate)}</dd>
              </div>
            </dl>
          </section>

          <div role="note" className="mt-4 flex items-start gap-3 rounded-xl border border-warning-line bg-warning-soft p-4 text-base text-gray-900">
            <IdCard size={22} strokeWidth={1.75} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
            <p>
              <span className="font-semibold text-warning">Đối chiếu trực tiếp trước khi xác nhận.</span> {appointment.citizenName
                ? ' Hỏi lại họ tên và ngày sinh của người đến tiêm, đối chiếu với thông tin trên và CMND/CCCD.'
                : ' Kiểm tra CMND/CCCD và họ tên của người đến tiêm. Hệ thống chưa hiển thị tên công dân trong danh sách hôm nay.'}
            </p>
          </div>

          <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 text-base text-gray-900">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-primary-600"
            />
            <span>Tôi đã đối chiếu CMND/CCCD và họ tên của người đến tiêm.</span>
          </label>

          <p id="verify-hint" role="status" className="mt-4 text-sm text-gray-500">
            {!checked ? 'Tick vào ô đối chiếu ở trên để tiếp tục.' : ''}
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <button type="button" onClick={() => navigate('/staff/queue')} className={secondaryBtn}>
              <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
              Quay lại
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              aria-disabled={!checked}
              aria-describedby="verify-hint"
              className={`${primaryBtn} ${!checked ? 'cursor-not-allowed bg-gray-200 text-gray-500 hover:bg-gray-200' : ''}`}
            >
              Xác nhận đúng bệnh nhân
            </button>
          </div>
        </>
      )}
    </div>
    </FlowLayout>
  )
}
