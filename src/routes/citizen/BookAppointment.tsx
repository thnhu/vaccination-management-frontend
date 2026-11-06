import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getVaccine } from '@/lib/api/vaccines'
import { getAllFacilities, type FacilityResponse } from '@/lib/api/facilities'
import { getRecommendations, type RecommendationItem } from '@/lib/api/advisor'
import { getCitizenRecords } from '@/lib/api/records'
import { bookAppointment } from '@/lib/api/appointments'
import type { VaccineResponse } from '@/lib/types/vaccine'
import type { AppointmentResponse } from '@/lib/types/appointment'
import { useAuth } from '@/lib/auth/useAuth'
import DoseScheduleStepper from '@/components/domain/DoseScheduleStepper'
import { formatDateVN, toInputDate } from '@/lib/utils/dateUtils'
import { apiErrorMessage, getApiErrorCode } from '@/lib/utils/errorMessages'
import { todayLocal } from '@/lib/utils/validators'

type PageError =
  | { type: 'slot_full' }
  | { type: 'existing_appt' }
  | { type: 'interval' }
  | { type: 'series_done' }
  | { type: 'race_condition' }
  | { type: 'generic'; message: string }

export default function BookAppointment() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { userId } = useAuth()

  const vaccineId = Number(searchParams.get('vaccineId'))

  const [vaccine, setVaccine] = useState<VaccineResponse | null>(null)
  const [recommendation, setRecommendation] = useState<RecommendationItem | null>(null)
  const [facilities, setFacilities] = useState<FacilityResponse[]>([])
  const [completedDoses, setCompletedDoses] = useState<{ doseNumber: number; administeredAt: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [selectedFacilityId, setSelectedFacilityId] = useState<number | null>(null)
  const [selectedDate, setSelectedDate] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<PageError | null>(null)
  const [success, setSuccess] = useState<AppointmentResponse | null>(null)

  useEffect(() => {
    if (!vaccineId) {
      navigate('/citizen/vaccines', { replace: true })
      return
    }

    Promise.all([
      getVaccine(vaccineId),
      getRecommendations(),
      getAllFacilities(),
      userId ? getCitizenRecords(userId) : Promise.resolve([]),
    ])
      .then(([v, recs, facs, records]) => {
        setVaccine(v)
        setRecommendation(recs.find((r) => r.vaccineId === vaccineId) ?? null)
        setFacilities(facs.filter((f) => f.active))

        const validForVaccine = records
          .filter((r) => r.vaccineId === vaccineId && r.status === 'VALID')
          .sort((a, b) => a.doseNumber - b.doseNumber)

        setCompletedDoses(
          validForVaccine.map((r) => ({ doseNumber: r.doseNumber, administeredAt: r.administeredAt })),
        )
      })
      .catch(() => setLoadError('Không thể tải dữ liệu. Vui lòng thử lại.'))
      .finally(() => setLoading(false))
  }, [vaccineId, userId, navigate])

  const earliestDate = recommendation?.earliestDate
  const seriesCompleted = recommendation?.status === 'SERIES_COMPLETED'
  // earliestDate from BE is a date; never allow before today (local) — BE rejects past dates with 500 (C11)
  const minDate = earliestDate && toInputDate(earliestDate) > todayLocal() ? toInputDate(earliestDate) : todayLocal()
  const canSubmit = selectedFacilityId !== null && selectedDate !== '' && selectedDate >= minDate && !submitting

  async function handleSubmit() {
    if (!canSubmit || !selectedFacilityId) return
    setSubmitting(true)
    setSubmitError(null)

    try {
      const result = await bookAppointment({ vaccineId, facilityId: selectedFacilityId, preferredDate: selectedDate })
      setSuccess(result)
    } catch (err: unknown) {
      const code = getApiErrorCode(err)
      if (code === 4002) setSubmitError({ type: 'slot_full' })
      else if (code === 4003) setSubmitError({ type: 'existing_appt' })
      else if (code === 4004) setSubmitError({ type: 'interval' })
      else if (code === 4007) setSubmitError({ type: 'series_done' })
      else if (code === undefined && (err as { response?: unknown })?.response) setSubmitError({ type: 'race_condition' })
      else setSubmitError({ type: 'generic', message: apiErrorMessage(err) })
    } finally {
      setSubmitting(false)
    }
  }

  /* ── Loading ── */
  if (loading) {
    return (
      <div className="max-w-md mx-auto space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-gray-100" />
        ))}
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="max-w-md mx-auto">
        <div className="rounded-xl bg-red-50 px-5 py-4 text-sm text-red-700">{loadError}</div>
        <button
          onClick={() => navigate('/citizen/vaccines')}
          className="mt-4 text-sm text-primary-600 hover:underline"
        >
          ← Quay lại danh sách vaccine
        </button>
      </div>
    )
  }

  /* ── Success screen ── */
  if (success) {
    return (
      <div className="max-w-md mx-auto">
        <div className="rounded-2xl border border-green-200 bg-green-50 p-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-600 text-white text-3xl">
            ✓
          </div>
          <h2 className="text-xl font-bold text-green-800">Đặt lịch thành công!</h2>
          <p className="mt-1 text-sm text-green-600">Lịch hẹn của bạn đã được ghi nhận.</p>
        </div>

        <div className="mt-4 rounded-xl border border-gray-200 bg-white divide-y divide-gray-100">
          {(
            [
              ['Vaccine', success.vaccineName],
              ['Cơ sở', success.facilityName],
              ['Ngày hẹn', formatDateVN(success.preferredDate)],
              ['Trạng thái', 'Đang chờ xác nhận'],
            ] as [string, string][]
          ).map(([label, value]) => (
            <div key={label} className="flex justify-between px-5 py-3 text-sm">
              <span className="text-gray-500">{label}</span>
              <span className="font-medium text-gray-900">{value}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={() => navigate('/citizen')}
            className="flex-1 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700"
          >
            Về trang chủ
          </button>
          <button
            onClick={() => navigate('/citizen/appointments')}
            className="flex-1 rounded-xl border border-gray-300 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Xem lịch hẹn
          </button>
        </div>
      </div>
    )
  }

  /* ── Main form ── */
  return (
    <div className="max-w-md mx-auto space-y-6">
      <button
        onClick={() => navigate('/citizen/vaccines')}
        className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900"
      >
        ← Chọn vaccine khác
      </button>

      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-primary-600">Đặt lịch tiêm</p>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">{vaccine?.name}</h1>
        {vaccine?.diseases?.length ? (
          <p className="mt-0.5 text-sm text-gray-500">
            Phòng bệnh: {vaccine.diseases.map((d) => d.name).join(', ')}
          </p>
        ) : null}
      </div>

      {/* Dose context stepper */}
      {vaccine?.doseSchedules && vaccine.doseSchedules.length > 0 && (
        <DoseScheduleStepper
          schedules={vaccine.doseSchedules}
          completedDoses={completedDoses}
          earliestDate={earliestDate}
          vaccineName={vaccine.name}
          diseaseName={vaccine.diseases?.[0]?.name}
        />
      )}

      {/* Series completed — block form */}
      {seriesCompleted ? (
        <div className="rounded-xl border border-green-200 bg-green-50 px-5 py-4">
          <p className="font-semibold text-green-800">Bạn đã hoàn thành toàn bộ phác đồ!</p>
          <p className="mt-1 text-sm text-green-600">Không cần đặt lịch thêm cho vaccine {vaccine?.name}.</p>
          <button
            onClick={() => navigate('/citizen/history')}
            className="mt-3 text-sm font-medium text-primary-600 hover:underline"
          >
            Xem lịch sử tiêm chủng →
          </button>
        </div>
      ) : (
        <>
          {/* Section 1: Facility */}
          <section>
            <h2 className="mb-1 text-sm font-semibold text-gray-900">1. Chọn cơ sở tiêm</h2>
            <p className="mb-3 text-xs text-gray-400">Chỉ hiển thị cơ sở đang nhận lịch. Cơ sở tạm ngưng đã được ẩn.</p>
            <div className="space-y-2">
              {facilities.map((f) => (
                <label
                  key={f.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3.5 transition ${
                    selectedFacilityId === f.id
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="facility"
                    className="mt-0.5 accent-primary-600"
                    checked={selectedFacilityId === f.id}
                    onChange={() => { setSelectedFacilityId(f.id); setSubmitError(null) }}
                  />
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{f.name}</p>
                    <p className="mt-0.5 text-xs text-gray-500">{f.wardName}, {f.provinceName}</p>
                  </div>
                </label>
              ))}

              {facilities.length === 0 && (
                <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
                  Hiện không có cơ sở nào đang nhận lịch.
                </p>
              )}
            </div>
          </section>

          {/* Section 2: Date */}
          <section>
            <h2 className="mb-1 text-sm font-semibold text-gray-900">2. Chọn ngày mong muốn</h2>
            {earliestDate && (
              <p className="mb-2.5 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700">
                Đủ điều kiện tiêm từ ngày <strong>{formatDateVN(earliestDate)}</strong>. Các ngày trước sẽ bị khoá.
              </p>
            )}
            <input
              type="date"
              min={minDate}
              value={selectedDate}
              onChange={(e) => { setSelectedDate(e.target.value); setSubmitError(null) }}
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </section>

          {/* Inline error */}
          {submitError && (
            <div
              className={`rounded-xl px-5 py-4 text-sm ${
                submitError.type === 'existing_appt'
                  ? 'border border-blue-200 bg-blue-50'
                  : submitError.type === 'race_condition'
                  ? 'border border-orange-200 bg-orange-50'
                  : 'border border-red-200 bg-red-50'
              }`}
            >
              {submitError.type === 'slot_full' && (
                <>
                  <p className="font-semibold text-red-800">Ngày này đã hết chỗ tại cơ sở đã chọn.</p>
                  <p className="mt-1 text-red-600">Vui lòng chọn ngày khác hoặc cơ sở khác.</p>
                  <button
                    onClick={() => { setSelectedDate(''); setSubmitError(null) }}
                    className="mt-2 text-xs font-medium text-primary-600 hover:underline"
                  >
                    Chọn ngày khác
                  </button>
                </>
              )}
              {submitError.type === 'existing_appt' && (
                <>
                  <p className="font-semibold text-blue-800">Bạn đã có lịch hẹn đang chờ cho vaccine này.</p>
                  <p className="mt-1 text-blue-600">Vui lòng hủy lịch cũ trước khi đặt lịch mới.</p>
                  <button
                    onClick={() => navigate('/citizen/appointments')}
                    className="mt-2 text-xs font-medium text-primary-600 hover:underline"
                  >
                    Xem lịch hẹn của tôi →
                  </button>
                </>
              )}
              {submitError.type === 'interval' && (
                <>
                  <p className="font-semibold text-red-800">Chưa đủ khoảng cách giữa các mũi.</p>
                  {earliestDate && (
                    <p className="mt-1 text-red-600">
                      Ngày sớm nhất có thể tiêm: <strong>{formatDateVN(earliestDate)}</strong>
                    </p>
                  )}
                </>
              )}
              {submitError.type === 'series_done' && (
                <p className="font-semibold text-red-800">Bạn đã hoàn thành toàn bộ phác đồ cho vaccine này.</p>
              )}
              {submitError.type === 'race_condition' && (
                <>
                  <p className="font-semibold text-orange-800">Rất tiếc, chỗ vừa hết ngay khi bạn xác nhận.</p>
                  <p className="mt-1 text-orange-600">Vui lòng thử ngày khác hoặc cơ sở khác.</p>
                  <button
                    onClick={() => { setSelectedDate(''); setSubmitError(null) }}
                    className="mt-2 text-xs font-medium text-primary-600 hover:underline"
                  >
                    Xem ngày khác
                  </button>
                </>
              )}
              {submitError.type === 'generic' && (
                <p className="text-red-800">{submitError.message}</p>
              )}
            </div>
          )}

          {/* Submit button */}
          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="w-full rounded-xl bg-primary-600 py-4 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? 'Đang xử lý...' : 'Xác nhận đặt lịch'}
          </button>
        </>
      )}
    </div>
  )
}
