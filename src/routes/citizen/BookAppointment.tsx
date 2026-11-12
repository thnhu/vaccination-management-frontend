import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, CalendarCheck, CheckCircle2, Clock, Info, MapPin, TriangleAlert } from 'lucide-react'
import { getVaccine } from '@/lib/api/vaccines'
import { getAllFacilities, type FacilityResponse } from '@/lib/api/facilities'
import { getRecommendations, type RecommendationItem } from '@/lib/api/advisor'
import { getCitizenRecords } from '@/lib/api/records'
import { bookAppointment } from '@/lib/api/appointments'
import type { VaccineResponse } from '@/lib/types/vaccine'
import type { AppointmentResponse } from '@/lib/types/appointment'
import { useAuth } from '@/lib/auth/useAuth'
import { Badge } from '@/components/domain/StatusBadge'
import DoseScheduleStepper from '@/components/domain/DoseScheduleStepper'
import { formatDateVN, toInputDate } from '@/lib/utils/dateUtils'
import { apiErrorMessage, getApiErrorCode } from '@/lib/utils/errorMessages'
import { todayLocal } from '@/lib/utils/validators'
import ErrorBanner from '@/components/ui/ErrorBanner'
import FieldError from '@/components/ui/FieldError'
import LoadingState from '@/components/ui/LoadingState'

type PageError =
  | { type: 'slot_full' }
  | { type: 'existing_appt' }
  | { type: 'interval' }
  | { type: 'series_done' }
  | { type: 'race_condition' }
  | { type: 'generic'; message: string }

const primaryBtn =
  'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500'
const secondaryBtn =
  'inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-gray-400 bg-white px-5 text-base font-semibold text-gray-700 hover:bg-gray-100'
const linkBtn = 'inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary-600 hover:underline'

const NOTICE = {
  danger:  'border-danger-line bg-danger-soft text-danger',
  info:    'border-info-line bg-info-soft text-info',
  warning: 'border-warning-line bg-warning-soft text-warning',
}

// Icon + title + (optional) next step. Colour is never the only signal.
function Notice({ tone, title, children }: { tone: keyof typeof NOTICE; title: string; children?: ReactNode }) {
  const Icon = tone === 'info' ? Info : TriangleAlert
  return (
    <div role="alert" className={`flex items-start gap-3 rounded-xl border p-4 ${NOTICE[tone]}`}>
      <Icon size={22} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 text-base">
        <p className="font-semibold">{title}</p>
        {children}
      </div>
    </div>
  )
}

export default function BookAppointment() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { userId } = useAuth()

  const vaccineId = Number(searchParams.get('vaccineId'))
  const preselectFacilityId = Number(searchParams.get('facilityId')) || null

  const [vaccine, setVaccine] = useState<VaccineResponse | null>(null)
  const [recommendation, setRecommendation] = useState<RecommendationItem | null>(null)
  const [facilities, setFacilities] = useState<FacilityResponse[]>([])
  const [completedDoses, setCompletedDoses] = useState<{ doseNumber: number; administeredAt: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [selectedFacilityId, setSelectedFacilityId] = useState<number | null>(null)
  const [selectedDate, setSelectedDate] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<PageError | null>(null)
  const [success, setSuccess] = useState<AppointmentResponse | null>(null)

  const errorRef = useRef<HTMLDivElement>(null)
  const dateRef = useRef<HTMLInputElement>(null)
  const successRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    document.title = vaccine ? `Đặt lịch ${vaccine.name} – Sổ Tiêm Chủng` : 'Đặt lịch tiêm – Sổ Tiêm Chủng'
  }, [vaccine])

  // On success the form disappears: move focus to the confirmation heading.
  useEffect(() => {
    if (success) successRef.current?.focus()
  }, [success])

  // Move focus to the error so keyboard/screen-reader users notice it (DESIGN.md §6).
  useEffect(() => {
    if (submitError) errorRef.current?.focus()
  }, [submitError])

  useEffect(() => {
    if (!vaccineId) {
      navigate('/citizen/vaccines', { replace: true })
      return
    }

    setLoading(true)
    setLoadError('')
    Promise.all([
      getVaccine(vaccineId),
      getRecommendations(),
      getAllFacilities(),
      userId ? getCitizenRecords(userId) : Promise.resolve([]),
    ])
      .then(([v, recs, facs, records]) => {
        setVaccine(v)
        setRecommendation(recs.find((r) => r.vaccineId === vaccineId) ?? null)
        const active = facs.filter((f) => f.active)
        setFacilities(active)
        // "Đặt lịch tại đây" on the public vaccine page passes ?facilityId= — preselect it if it is valid.
        setSelectedFacilityId((current) =>
          current ?? (active.some((f) => f.id === preselectFacilityId) ? preselectFacilityId : null),
        )

        const validForVaccine = records
          .filter((r) => r.vaccineId === vaccineId && r.status === 'VALID')
          .sort((a, b) => a.doseNumber - b.doseNumber)

        setCompletedDoses(
          validForVaccine.map((r) => ({ doseNumber: r.doseNumber, administeredAt: r.administeredAt })),
        )
      })
      .catch(() => setLoadError('Không tải được thông tin đặt lịch. Kiểm tra kết nối mạng rồi thử lại.'))
      .finally(() => setLoading(false))
  }, [vaccineId, userId, navigate, reloadKey, preselectFacilityId])

  const earliestDate = recommendation?.earliestDate
  const seriesCompleted = recommendation?.status === 'SERIES_COMPLETED'
  // earliestDate from BE is a date; never allow before today (local) — BE rejects past dates with 500 (C11)
  const minDate = earliestDate && toInputDate(earliestDate) > todayLocal() ? toInputDate(earliestDate) : todayLocal()
  const dateTooEarly = selectedDate !== '' && selectedDate < minDate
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
      <div className="mx-auto max-w-md">
        <LoadingState label="Đang tải thông tin đặt lịch…" rows={3} />
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-md">
        <ErrorBanner message={loadError} onRetry={() => setReloadKey((k) => k + 1)} />
        <Link to="/citizen/vaccines" className={`${linkBtn} mt-4`}>
          <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
          Quay lại danh sách vắc xin
        </Link>
      </div>
    )
  }

  /* ── Success screen: the booking as a dose row (DESIGN.md §1), then what to bring ── */
  if (success) {
    const [yyyy, mm, dd] = success.preferredDate.slice(0, 10).split('-')
    return (
      <div className="mx-auto max-w-xl">
        <div role="status" className="rounded-xl border border-success-line bg-success-soft p-6 text-center">
          <CheckCircle2 size={44} strokeWidth={1.75} className="mx-auto text-success" aria-hidden="true" />
          <h1 ref={successRef} tabIndex={-1} className="mt-3 text-2xl font-bold text-success focus:outline-none">Đặt lịch thành công</h1>
          <p className="mt-1 text-base text-gray-700">Lịch hẹn của bạn đã được ghi nhận.</p>
        </div>

        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:gap-4 lg:p-6">
          <div className="flex items-baseline gap-2 sm:w-20 sm:shrink-0 sm:flex-col sm:items-center sm:gap-0 sm:text-center">
            <p className="text-2xl font-bold tabular-nums text-gray-900">{dd}/{mm}</p>
            <p className="text-sm tabular-nums text-gray-500">{yyyy}</p>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold text-gray-900">{success.vaccineName}</p>
            <p className="text-base text-gray-500">{success.facilityName}</p>
          </div>
          <Badge label="Đã đặt lịch" tone="info" Icon={CalendarCheck} className="self-start sm:self-center" />
        </div>

        <section aria-labelledby="book-bring" className="mt-4 rounded-xl border border-gray-200 bg-white p-4 lg:p-6">
          <h2 id="book-bring" className="text-lg font-semibold text-gray-900">Khi đến tiêm</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-base text-gray-700 marker:text-gray-500">
            <li>Mang căn cước công dân để nhân viên y tế đối chiếu với lịch hẹn.</li>
            <li>Báo cho nhân viên y tế nếu bạn đang sốt, đang mang thai hoặc từng phản ứng nặng sau tiêm.</li>
            <li>Sau khi tiêm, ở lại cơ sở khoảng 30 phút để được theo dõi.</li>
          </ul>
        </section>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link to="/citizen/appointments" className={primaryBtn}>Xem lịch hẹn</Link>
          <Link to="/citizen" className={secondaryBtn}>Về trang chủ</Link>
        </div>
      </div>
    )
  }

  const selectedFacility = facilities.find((f) => f.id === selectedFacilityId)
  const totalDoses = vaccine?.doseSchedules?.length ?? 0
  const nextDose = Math.min(completedDoses.length + 1, totalDoses || 1)
  const summaryRows: [string, string, boolean][] = [
    ['Vắc xin', vaccine?.name ?? '', true],
    ['Mũi', totalDoses > 1 ? `Mũi ${nextDose} trên ${totalDoses}` : totalDoses === 1 ? 'Mũi 1' : '', true],
    ['Cơ sở', selectedFacility?.name ?? 'Chưa chọn', !!selectedFacility],
    ['Ngày', selectedDate && !dateTooEarly ? formatDateVN(selectedDate) : 'Chưa chọn', !!selectedDate && !dateTooEarly],
  ]

  /* ── Main form: steps on the left, sticky summary + confirm on the right (xl); one column below ── */
  return (
    <div className="mx-auto max-w-xl space-y-6 xl:max-w-none">
      <Link to="/citizen/vaccines" className={linkBtn}>
        <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
        Chọn vắc xin khác
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">{vaccine?.name}</h1>
        {vaccine?.diseases?.length ? (
          <p className="mt-1 text-base text-gray-500">
            Phòng bệnh: {vaccine.diseases.map((d) => d.name).join(', ')}
          </p>
        ) : null}
      </div>

      {seriesCompleted ? (
        <div role="status" className="rounded-xl border border-success-line bg-success-soft p-4">
          <p className="flex items-center gap-2 text-base font-semibold text-success">
            <CheckCircle2 size={20} strokeWidth={1.75} aria-hidden="true" />
            Bạn đã hoàn thành toàn bộ phác đồ
          </p>
          <p className="mt-1 text-base text-gray-700">Không cần đặt lịch thêm cho {vaccine?.name}.</p>
          <Link to="/citizen/history" className={`${linkBtn} mt-1`}>Xem lịch sử tiêm chủng</Link>
        </div>
      ) : (
        <div className="space-y-6 xl:grid xl:grid-cols-[minmax(0,1fr)_21rem] xl:items-start xl:gap-8 xl:space-y-0">
          <div className="min-w-0 space-y-6">
            {vaccine?.doseSchedules && vaccine.doseSchedules.length > 0 && (
              <DoseScheduleStepper
                schedules={vaccine.doseSchedules}
                completedDoses={completedDoses}
                earliestDate={earliestDate}
              />
            )}

            {/* Step 1: facility */}
            <fieldset aria-describedby="book-facility-hint">
              <legend className="text-lg font-semibold text-gray-900">1. Chọn cơ sở tiêm</legend>
              <p id="book-facility-hint" className="mb-3 mt-0.5 text-sm text-gray-500">Chỉ hiển thị cơ sở đang nhận lịch.</p>
              <div className="space-y-2">
                {facilities.map((f) => {
                  const selected = selectedFacilityId === f.id
                  return (
                    <label
                      key={f.id}
                      className={`flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border p-4 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-primary-600 ${
                        selected ? 'border-primary-600 bg-primary-50' : 'border-gray-400 bg-white hover:bg-gray-100'
                      }`}
                    >
                      <input
                        type="radio"
                        name="facility"
                        className="mt-1 h-5 w-5 shrink-0 accent-primary-600"
                        checked={selected}
                        onChange={() => { setSelectedFacilityId(f.id); setSubmitError(null) }}
                      />
                      <span className="min-w-0 space-y-1">
                        <span className="block text-base font-semibold text-gray-900">{f.name}</span>
                        <span className="flex gap-2 text-sm text-gray-500">
                          <MapPin size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
                          <span>{[f.address, f.provinceName].filter(Boolean).join(', ')}</span>
                        </span>
                        {f.openingHours && (
                          <span className="flex gap-2 text-sm text-gray-500">
                            <Clock size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
                            <span><span className="sr-only">Giờ mở cửa: </span>{f.openingHours}</span>
                          </span>
                        )}
                      </span>
                    </label>
                  )
                })}

                {facilities.length === 0 && (
                  <Notice tone="warning" title="Hiện không có cơ sở nào đang nhận lịch.">
                    <p className="mt-0.5">Vui lòng quay lại sau.</p>
                  </Notice>
                )}
              </div>
            </fieldset>

            {/* Step 2: date */}
            <div>
              <label htmlFor="book-date" className="text-lg font-semibold text-gray-900">2. Chọn ngày mong muốn</label>
              <p id="book-date-hint" className="mb-3 mt-0.5 text-sm text-gray-500">
                {earliestDate
                  ? `Bạn đủ điều kiện tiêm từ ${formatDateVN(earliestDate)}; các ngày trước đó không chọn được.`
                  : 'Chọn từ hôm nay trở đi.'}{' '}
                Định dạng ngày/tháng/năm.
              </p>
              <input
                id="book-date"
                ref={dateRef}
                type="date"
                min={minDate}
                value={selectedDate}
                onChange={(e) => { setSelectedDate(e.target.value); setSubmitError(null) }}
                aria-describedby={dateTooEarly ? 'book-date-hint book-date-error' : 'book-date-hint'}
                aria-invalid={dateTooEarly || undefined}
                className="min-h-12 w-full max-w-xs rounded-lg border border-gray-400 bg-white px-4 text-base"
              />
              {dateTooEarly && (
                <FieldError id="book-date-error" message={`Chọn ngày từ ${formatDateVN(minDate)} trở đi.`} />
              )}
            </div>
          </div>

          {/* Summary + confirm: sticky on wide screens, below the steps otherwise */}
          <aside aria-labelledby="book-summary" className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 lg:p-6 xl:sticky xl:top-6">
            <h2 id="book-summary" className="text-lg font-semibold text-gray-900">Lịch hẹn của bạn</h2>
            <dl className="divide-y divide-gray-200">
              {summaryRows
                .filter(([, value]) => value)
                .map(([label, value, filled]) => (
                  <div key={label} className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0">
                    <dt className="shrink-0 text-sm text-gray-500">{label}</dt>
                    <dd className={`text-right text-base ${filled ? 'font-semibold text-gray-900' : 'text-gray-500'}`}>{value}</dd>
                  </div>
                ))}
            </dl>

            {submitError && (
              <div ref={errorRef} tabIndex={-1} className="focus:outline-none">
                {submitError.type === 'slot_full' && (
                  <Notice tone="danger" title="Ngày này đã hết chỗ tại cơ sở đã chọn.">
                    <p className="mt-0.5">Vui lòng chọn ngày khác hoặc cơ sở khác.</p>
                    <button
                      type="button"
                      onClick={() => { setSelectedDate(''); setSubmitError(null); dateRef.current?.focus() }}
                      className={`${linkBtn} mt-1`}
                    >
                      Chọn ngày khác
                    </button>
                  </Notice>
                )}
                {submitError.type === 'existing_appt' && (
                  <Notice tone="info" title="Bạn đã có lịch hẹn đang chờ cho vắc xin này.">
                    <p className="mt-0.5">Hãy hủy lịch cũ trước khi đặt lịch mới.</p>
                    <Link to="/citizen/appointments" className={`${linkBtn} mt-1`}>Xem lịch hẹn của tôi</Link>
                  </Notice>
                )}
                {submitError.type === 'interval' && (
                  <Notice tone="danger" title="Chưa đủ khoảng cách giữa các mũi.">
                    {earliestDate && (
                      <p className="mt-0.5">
                        Ngày sớm nhất có thể tiêm: <strong>{formatDateVN(earliestDate)}</strong>
                      </p>
                    )}
                  </Notice>
                )}
                {submitError.type === 'series_done' && (
                  <Notice tone="danger" title="Bạn đã hoàn thành toàn bộ phác đồ cho vắc xin này." />
                )}
                {submitError.type === 'race_condition' && (
                  <Notice tone="warning" title="Rất tiếc, chỗ vừa hết ngay khi bạn xác nhận.">
                    <p className="mt-0.5">Vui lòng thử ngày khác hoặc cơ sở khác.</p>
                    <button
                      type="button"
                      onClick={() => { setSelectedDate(''); setSubmitError(null); dateRef.current?.focus() }}
                      className={`${linkBtn} mt-1`}
                    >
                      Chọn ngày khác
                    </button>
                  </Notice>
                )}
                {submitError.type === 'generic' && <Notice tone="danger" title={submitError.message} />}
              </div>
            )}

            <div>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!canSubmit}
                aria-describedby={!canSubmit && !submitting ? 'book-submit-hint' : undefined}
                className={primaryBtn}
              >
                {submitting ? 'Đang xử lý…' : 'Xác nhận đặt lịch'}
              </button>
              <p id="book-submit-hint" role="status" className="mt-2 text-sm text-gray-500">
                {canSubmit || submitting
                  ? ''
                  : selectedFacilityId === null && selectedDate === ''
                  ? 'Chọn cơ sở và ngày để tiếp tục.'
                  : selectedFacilityId === null
                  ? 'Chọn cơ sở tiêm để tiếp tục.'
                  : selectedDate === ''
                  ? 'Chọn ngày để tiếp tục.'
                  : 'Ngày đã chọn chưa hợp lệ.'}
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
