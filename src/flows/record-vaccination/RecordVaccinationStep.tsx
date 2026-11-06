import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { recordVaccination, type ReactionRequest } from '@/lib/api/records'
import type { ReactionSeverity } from '@/lib/types/enums'
import { formatDateVN } from '@/lib/utils/dateUtils'
import { getErrorMessage } from '@/lib/utils/errorMessages'
import StatusBadge from '@/components/domain/StatusBadge'
import ReactionChip from '@/components/domain/ReactionChip'
import type { VaccinationRecordResponse } from '@/lib/types/record'
import { useRecordFlow } from './recordFlowStorage'

const SEVERITIES: ReactionSeverity[] = ['MILD', 'MODERATE', 'SEVERE']

export default function RecordVaccinationStep() {
  const navigate = useNavigate()
  const { appointment, selectedBatch, setStep, reset } = useRecordFlow()

  const [reactions, setReactions] = useState<ReactionRequest[]>([])
  const [symptom, setSymptom] = useState('')
  const [severity, setSeverity] = useState<ReactionSeverity>('MILD')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<VaccinationRecordResponse | null>(null)

  if (!appointment || !selectedBatch) return null

  function addReaction() {
    if (!symptom.trim()) return
    setReactions((r) => [
      ...r,
      { symptom: symptom.trim(), severity, onsetAt: new Date().toISOString(), reportSource: 'STAFF_OBSERVED' },
    ])
    setSymptom('')
    setSeverity('MILD')
  }

  function removeReaction(idx: number) {
    setReactions((r) => r.filter((_, i) => i !== idx))
  }

  async function handleSubmit() {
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
      const code = (err as { response?: { data?: { code?: number } } })?.response?.data?.code ?? 9999
      setError(getErrorMessage(code))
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
      <div className="max-w-lg">
        <div className="rounded-2xl border border-green-200 bg-green-50 p-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-600 text-3xl text-white">
            ✓
          </div>
          <h2 className="text-xl font-bold text-green-800">Đã ghi nhận tiêm chủng</h2>
          <p className="mt-1 text-sm text-green-600">Giao dịch hoàn tất trong một transaction duy nhất:</p>
        </div>

        <div className="mt-4 space-y-2">
          <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-5 py-3">
            <span className="text-green-600">✓</span>
            <span className="text-sm text-gray-700">
              Vaccination record #{result.id} đã tạo · <StatusBadge status={result.status} />
            </span>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-5 py-3">
            <span className="text-green-600">✓</span>
            <span className="text-sm text-gray-700">
              Appointment #{appointment.id} chuyển sang <StatusBadge status="VACCINATED" />
            </span>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-5 py-3">
            <span className="text-green-600">✓</span>
            <span className="text-sm text-gray-700">
              Đã trừ tồn kho lô {selectedBatch.batchNumber}
            </span>
          </div>
        </div>

        {result.reactions.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {result.reactions.map((r) => <ReactionChip key={r.id} reaction={r} />)}
          </div>
        )}

        <button
          onClick={handleNext}
          className="mt-6 w-full rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700"
        >
          Ghi nhận ca tiếp theo →
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-lg">
      <p className="text-sm font-semibold text-primary-600">Bước 3/3</p>
      <h1 className="mt-1 text-2xl font-bold text-gray-900">Xác nhận và ghi nhận tiêm</h1>

      {/* Read-only summary */}
      <div className="mt-5 rounded-xl border border-gray-200 bg-white divide-y divide-gray-100">
        {(
          [
            ['Lịch hẹn', `#${appointment.id}`],
            ['Vaccine', appointment.vaccineName],
            ['Ngày hẹn', formatDateVN(appointment.preferredDate)],
            ['Lô vaccine', selectedBatch.batchNumber],
            ['Hạn dùng', formatDateVN(selectedBatch.expiryDate)],
          ] as [string, string][]
        ).map(([label, value]) => (
          <div key={label} className="flex justify-between px-5 py-3 text-sm">
            <span className="text-gray-500">{label}</span>
            <span className="font-medium text-gray-900">{value}</span>
          </div>
        ))}
      </div>

      {/* Reaction entry */}
      <div className="mt-5">
        <h2 className="mb-2 text-sm font-semibold text-gray-900">Phản ứng sau tiêm (nếu có)</h2>
        <div className="flex gap-2">
          <input
            value={symptom}
            onChange={(e) => setSymptom(e.target.value)}
            placeholder="VD: Sốt nhẹ, sưng tại chỗ tiêm..."
            className="flex-1 rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
          />
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value as ReactionSeverity)}
            className="rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
          >
            {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button
            onClick={addReaction}
            disabled={!symptom.trim()}
            className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            + Thêm
          </button>
        </div>

        {reactions.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {reactions.map((r, i) => (
              <span key={i} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm">
                {r.symptom} · {r.severity}
                <button onClick={() => removeReaction(i)} className="text-gray-400 hover:text-red-600">×</button>
              </span>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</div>
      )}

      <div className="mt-6 flex gap-3">
        <button
          onClick={() => setStep(2)}
          disabled={submitting}
          className="flex-1 rounded-xl border border-gray-300 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
        >
          ← Quay lại
        </button>
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="flex-1 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting ? 'Đang ghi nhận...' : 'Ghi nhận tiêm'}
        </button>
      </div>
    </div>
  )
}
