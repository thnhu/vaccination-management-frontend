import { useState } from 'react'
import { getCitizenRecords, invalidateRecord } from '@/lib/api/records'
import type { VaccinationRecordResponse } from '@/lib/types/record'
import { getErrorMessage } from '@/lib/utils/errorMessages'
import RecordLineage from '@/components/domain/RecordLineage'

export default function RecordCorrection() {
  const [citizenId, setCitizenId] = useState('')
  const [records, setRecords] = useState<VaccinationRecordResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)

  const [invalidatingId, setInvalidatingId] = useState<number | null>(null)
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSearch() {
    const id = Number(citizenId)
    if (!id) return
    setLoading(true)
    setError('')
    setSearched(true)
    try {
      const data = await getCitizenRecords(id)
      setRecords(data)
    } catch (err: unknown) {
      const code = (err as { response?: { data?: { code?: number } } })?.response?.data?.code ?? 9999
      setError(getErrorMessage(code))
      setRecords([])
    } finally {
      setLoading(false)
    }
  }

  async function handleInvalidate(id: number) {
    if (!reason.trim()) return
    setSubmitting(true)
    try {
      const invalidated = await invalidateRecord(id, reason.trim())
      const id2 = Number(citizenId)
      // getCitizenRecords always filters to VALID only (per api-contract.md), so the
      // just-invalidated record would vanish on a plain refetch — keep it locally and
      // merge in the fresh VALID list (which now includes the new correction record).
      const fresh = id2 ? await getCitizenRecords(id2) : []
      setRecords([invalidated, ...fresh.filter((r) => r.id !== invalidated.id)])
      setInvalidatingId(null)
      setReason('')
    } catch (err: unknown) {
      const code = (err as { response?: { data?: { code?: number } } })?.response?.data?.code ?? 9999
      setError(getErrorMessage(code))
    } finally {
      setSubmitting(false)
    }
  }

  // Each correction record points back via replacesRecordId — map original id -> its correction, then
  // render one lineage chain per original (non-correction) record.
  const replacedByMap = Object.fromEntries(
    records.filter((r) => r.replacesRecordId != null).map((r) => [r.replacesRecordId as number, r]),
  )
  const roots = records.filter((r) => r.replacesRecordId == null)

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Đính chính bản ghi</h1>
      <p className="mt-1 text-sm text-gray-500">
        Vô hiệu hóa bản ghi sai và tạo bản đính chính. Không có thao tác sửa/xóa trực tiếp.
      </p>

      <div className="mt-5 flex gap-2 max-w-md">
        <input
          value={citizenId}
          onChange={(e) => setCitizenId(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder="Nhập Citizen ID (user_id)"
          className="flex-1 rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
        />
        <button
          onClick={handleSearch}
          disabled={!citizenId || loading}
          className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-40"
        >
          Tìm
        </button>
      </div>

      {loading && (
        <div className="mt-5 space-y-3">
          {[1, 2].map((i) => <div key={i} className="h-32 animate-pulse rounded-xl bg-gray-100" />)}
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</div>
      )}

      {!loading && !error && searched && records.length === 0 && (
        <p className="mt-5 text-sm text-gray-400">Công dân này chưa có bản ghi tiêm chủng nào.</p>
      )}

      {!loading && !error && records.length > 0 && (
        <div className="mt-5 space-y-4">
          {roots
            .map((root) => {
              const replacement = replacedByMap[root.id]
              const target = replacement ?? root
              return (
                <div key={root.id} className="space-y-3">
                  <RecordLineage record={root} replacedBy={replacement} />

                  {target.status === 'VALID' && (
                    <div className="rounded-xl border border-gray-200 bg-white p-4">
                      {invalidatingId === target.id ? (
                        <div className="space-y-2">
                          <label className="block text-sm font-semibold text-gray-700">
                            Lý do đính chính (bắt buộc)
                          </label>
                          <textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            rows={2}
                            className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
                            placeholder="VD: Ghi nhầm số lô, đã xác minh lại với bệnh nhân"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => { setInvalidatingId(null); setReason('') }}
                              className="flex-1 rounded-xl border border-gray-300 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                            >
                              Hủy
                            </button>
                            <button
                              onClick={() => handleInvalidate(target.id)}
                              disabled={!reason.trim() || submitting}
                              className="flex-1 rounded-xl bg-red-600 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-40"
                            >
                              {submitting ? 'Đang xử lý...' : 'Xác nhận vô hiệu hóa'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setInvalidatingId(target.id)}
                          className="text-sm font-semibold text-red-600 hover:underline"
                        >
                          Vô hiệu hóa & đính chính bản ghi #{target.id}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
        </div>
      )}
    </div>
  )
}
