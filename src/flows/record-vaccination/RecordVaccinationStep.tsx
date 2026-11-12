import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Plus, X } from 'lucide-react'
import { recordVaccination, type ReactionRequest } from '@/lib/api/records'
import type { ReactionSeverity } from '@/lib/types/enums'
import { formatDateVN } from '@/lib/utils/dateUtils'
import { apiErrorMessage } from '@/lib/utils/errorMessages'
import StatusBadge from '@/components/domain/StatusBadge'
import ReactionChip from '@/components/domain/ReactionChip'
import type { VaccinationRecordResponse } from '@/lib/types/record'
import { useRecordFlow } from './recordFlowStorage'
import FlowLayout from './FlowLayout'
import ErrorBanner from '@/components/ui/ErrorBanner'

const SEVERITIES: ReactionSeverity[] = ['MILD', 'MODERATE', 'SEVERE']
const SEVERITY_LABEL: Record<ReactionSeverity, string> = { MILD: 'Nhẹ', MODERATE: 'Vừa', SEVERE: 'Nặng' }

const primaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500'
const secondaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-gray-400 bg-white px-5 text-base font-semibold text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-500'
const fieldClass = 'mt-1.5 min-h-11 w-full rounded-lg border border-gray-400 bg-white px-4 text-base'

export default function RecordVaccinationStep() {
  const navigate = useNavigate()
  const { appointment, selectedBatch, setStep, reset } = useRecordFlow()

  const [reactions, setReactions] = useState<ReactionRequest[]>([])
  const [symptom, setSymptom] = useState('')
  const [severity, setSeverity] = useState<ReactionSeverity>('MILD')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<VaccinationRecordResponse | null>(null)
  const [announce, setAnnounce] = useState('')

  const headingRef = useRef<HTMLHeadingElement>(null)
  const symptomRef = useRef<HTMLInputElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.title = result
      ? 'Đã ghi nhận tiêm – Sổ Tiêm Chủng'
      : 'Ghi nhận tiêm – Bước 3: Xác nhận – Sổ Tiêm Chủng'
    headingRef.current?.focus()
  }, [result])

  useEffect(() => {
    if (error) errorRef.current?.focus()
  }, [error])

  // Flow state is lost on reload / direct URL: go back to the queue instead of a blank page.
  const missingState = !appointment || !selectedBatch
  useEffect(() => {
    if (missingState) navigate('/staff/queue', { replace: true })
  }, [missingState, navigate])

  if (!appointment || !selectedBatch) return null

  function addReaction() {
    if (!symptom.trim()) return
    setReactions((r) => [
      ...r,
      { symptom: symptom.trim(), severity, onsetAt: new Date().toISOString(), reportSource: 'STAFF_OBSERVED' },
    ])
    setAnnounce(`Đã thêm phản ứng ${symptom.trim()}`)
    setSymptom('')
    setSeverity('MILD')
    symptomRef.current?.focus()
  }

  function removeReaction(idx: number) {
    setAnnounce(`Đã xóa phản ứng ${reactions[idx]?.symptom ?? ''}`)
    setReactions((r) => r.filter((_, i) => i !== idx))
    symptomRef.current?.focus()
  }

  async function handleSubmit() {
    // A typed-but-not-added symptom would be silently dropped, and records cannot be edited afterwards.
    if (symptom.trim()) {
      setError('Bạn đã nhập một triệu chứng nhưng chưa thêm vào danh sách. Bấm “Thêm phản ứng”, hoặc xóa chữ đã nhập, rồi ghi nhận tiêm.')
      symptomRef.current?.focus()
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const record = await recordVaccination({
        appointmentId: appointment!.id,
        batchId: selectedBatch!.id,
        reactions: reactions.length > 0 ? reactions : undefined,
      })
      setResult(record)
    } catch (err: unknown) {
      const noResponse = !(err as { response?: unknown })?.response
      setError(
        noResponse
          ? 'Mất kết nối khi ghi nhận, chưa rõ bản ghi đã được tạo hay chưa. Hãy kiểm tra danh sách hẹn hôm nay trước khi thử lại để tránh ghi trùng.'
          : apiErrorMessage(err),
      )
    } finally {
      setSubmitting(false)
    }
  }

  function handleNext() {
    reset()
    navigate('/staff/queue')
  }

  if (result) {
    return (
      <div className="max-w-3xl">
        <div className="rounded-xl border border-success-line bg-success-soft p-6 text-center">
          <CheckCircle2 size={44} strokeWidth={1.75} className="mx-auto text-success" aria-hidden="true" />
          <h1 ref={headingRef} tabIndex={-1} className="mt-3 text-2xl font-bold text-success focus:outline-none">
            Đã ghi nhận tiêm chủng
          </h1>
          <p className="mt-1 text-base text-gray-700">Ba việc sau đã hoàn tất cùng lúc:</p>
        </div>

        <section aria-labelledby="record-who" className="mt-4 rounded-xl border border-gray-200 bg-white p-5">
          <h2 id="record-who" className="text-lg font-semibold text-gray-900">Thông tin truy vết</h2>
          <p className="mt-0.5 text-sm text-gray-700">Lưu lại để liên hệ người được tiêm khi cần (ví dụ thu hồi lô).</p>
          <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
            {(
              [
                ['Người được tiêm', result.citizenName],
                ['Mã công dân', String(result.citizenId)],
                ['Vắc xin', `${result.vaccineName} · mũi ${result.doseNumber}`],
                ['Số lô', result.batchNumber],
                ['Cơ sở', result.facilityName],
                ['Thời điểm tiêm', `${formatDateVN(result.administeredAt)} ${new Date(result.administeredAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`],
              ] as [string, string][]
            ).map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-gray-700">{label}</dt>
                <dd className="text-base font-semibold text-gray-900">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <ul className="mt-4 divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
          <li className="flex items-start gap-3 px-4 py-3 text-base text-gray-900">
            <CheckCircle2 size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
            <span className="flex flex-wrap items-center gap-2">
              Đã tạo bản ghi tiêm chủng <StatusBadge status={result.status} />
            </span>
          </li>
          <li className="flex items-start gap-3 px-4 py-3 text-base text-gray-900">
            <CheckCircle2 size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
            <span className="flex flex-wrap items-center gap-2">
              Lịch hẹn số {appointment.id} chuyển sang <StatusBadge status="VACCINATED" />
            </span>
          </li>
          <li className="flex items-start gap-3 px-4 py-3 text-base text-gray-900">
            <CheckCircle2 size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
            <span>Đã trừ tồn kho của lô {selectedBatch.batchNumber}</span>
          </li>
        </ul>

        {result.reactions.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-base font-medium text-gray-900">Phản ứng đã ghi nhận</p>
            <ul className="flex flex-wrap gap-2">
              {result.reactions.map((r) => (
                <li key={r.id}>
                  <ReactionChip reaction={r} />
                </li>
              ))}
            </ul>
          </div>
        )}

        <button type="button" onClick={handleNext} className={`${primaryBtn} mt-6`}>
          Ghi nhận ca tiếp theo
        </button>
      </div>
    )
  }

  return (
    <FlowLayout current={3}>
    <div>
      <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold text-gray-900 focus:outline-none lg:text-3xl">
        Xác nhận và ghi nhận tiêm
      </h1>
      <p className="mt-1 text-base text-gray-500">
        Kiểm tra lại thông tin. Sau khi ghi nhận, bản ghi không sửa trực tiếp được mà chỉ đính chính.
      </p>

      <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
      {/* Read-only summary */}
      <section aria-labelledby="record-summary">
        <h2 id="record-summary" className="text-lg font-semibold text-gray-900">Thông tin mũi tiêm</h2>
        <dl className="mt-2 divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
          {(
            [
              ...(appointment.citizenName ? [['Người được tiêm', appointment.citizenName] as [string, string]] : []),
              ['Vắc xin', appointment.vaccineName],
              ['Lịch hẹn số', String(appointment.id)],
              ['Ngày hẹn', formatDateVN(appointment.preferredDate)],
              ['Lô', selectedBatch.batchNumber],
              ['Hạn dùng', formatDateVN(selectedBatch.expiryDate)],
            ] as [string, string][]
          ).map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-4 px-4 py-3">
              <dt className="text-sm text-gray-500">{label}</dt>
              <dd className="text-lg font-semibold text-gray-900 text-right">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Reaction entry */}
      <section aria-labelledby="record-reactions">
        <h2 id="record-reactions" className="text-lg font-semibold text-gray-900">Phản ứng sau tiêm</h2>
        <p className="mt-0.5 text-sm text-gray-500">Không bắt buộc. Chỉ thêm nếu bệnh nhân có phản ứng.</p>

        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_8rem]">
          <div>
            <label htmlFor="reaction-symptom" className="block text-base font-medium text-gray-900">Triệu chứng</label>
            <input
              id="reaction-symptom"
              ref={symptomRef}
              value={symptom}
              onChange={(e) => setSymptom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addReaction()
                }
              }}
              autoComplete="off"
              className={fieldClass}
            />
            <p className="mt-1 text-sm text-gray-500">Ví dụ: sốt nhẹ, sưng tại chỗ tiêm.</p>
          </div>
          <div>
            <label htmlFor="reaction-severity" className="block text-base font-medium text-gray-900">Mức độ</label>
            <select
              id="reaction-severity"
              value={severity}
              onChange={(e) => setSeverity(e.target.value as ReactionSeverity)}
              className={fieldClass}
            >
              {SEVERITIES.map((s) => <option key={s} value={s}>{SEVERITY_LABEL[s]}</option>)}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={addReaction}
          disabled={!symptom.trim()}
          aria-describedby={!symptom.trim() ? 'reaction-add-hint' : undefined}
          className={`${secondaryBtn} mt-3`}
        >
          <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
          Thêm phản ứng
        </button>
        <p id="reaction-add-hint" className="mt-1 text-sm text-gray-500">
          {!symptom.trim() ? 'Nhập triệu chứng để thêm.' : ''}
        </p>

        <p role="status" className="sr-only">{announce}</p>

        {reactions.length > 0 && (
          <ul aria-label="Phản ứng đã thêm" className="mt-3 space-y-2">
            {reactions.map((r, i) => (
              <li key={i} className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white py-1 pl-4 pr-1">
                <span className="text-base text-gray-900">
                  <span className="font-medium">{r.symptom}</span>
                  <span className="text-gray-700"> · Mức {SEVERITY_LABEL[r.severity].toLowerCase()}</span>
                </span>
                <button
                  type="button"
                  onClick={() => removeReaction(i)}
                  aria-label={`Xóa phản ứng ${r.symptom}`}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 hover:text-danger"
                >
                  <X size={20} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      </div>

      {error && (
        <div ref={errorRef} tabIndex={-1} aria-label="Lỗi khi ghi nhận" className="mt-6 focus:outline-none">
          <ErrorBanner message={error} />
        </div>
      )}

      <div role="note" className="mt-6 rounded-xl border border-warning-line bg-warning-soft p-4 text-base text-gray-900">
        <p className="font-semibold text-warning">Kiểm tra lại trước khi ghi nhận</p>
        <p className="mt-0.5">
          Bấm “Ghi nhận tiêm” sẽ trừ 1 liều khỏi lô {selectedBatch.batchNumber} và chuyển lịch hẹn sang “Đã tiêm”.
          Bản ghi chỉ có thể đính chính, không xóa được.
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => setStep(2)} disabled={submitting} className={secondaryBtn}>
          <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
          Quay lại
        </button>
        <button type="button" onClick={handleSubmit} disabled={submitting} className={`${primaryBtn} min-w-48`}>
          {submitting ? 'Đang ghi nhận…' : 'Ghi nhận tiêm'}
        </button>
      </div>
    </div>
    </FlowLayout>
  )
}
