import { useEffect, useState } from 'react'
import { getCitizenRecords } from '@/lib/api/records'
import type { VaccinationRecordResponse } from '@/lib/types/record'
import { useAuth } from '@/lib/auth/useAuth'
import RecordLineage from '@/components/domain/RecordLineage'

export default function VaccinationHistory() {
  const { userId } = useAuth()
  const [records, setRecords] = useState<VaccinationRecordResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userId) return
    getCitizenRecords(userId)
      .then(setRecords)
      .catch(() => setError('Không thể tải lịch sử tiêm chủng. Vui lòng thử lại.'))
      .finally(() => setLoading(false))
  }, [userId])

  const byVaccine = records.reduce<Record<string, VaccinationRecordResponse[]>>((acc, r) => {
    (acc[r.vaccineName] ??= []).push(r)
    return acc
  }, {})

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Lịch sử tiêm</h1>
      <p className="mt-1 text-sm text-gray-500">Toàn bộ bản ghi tiêm còn hiệu lực (VALID) của bạn.</p>

      {loading && (
        <div className="mt-5 space-y-3">
          {[1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-gray-100" />)}
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</div>
      )}

      {!loading && !error && (
        <div className="mt-5 space-y-6">
          {Object.entries(byVaccine).map(([vaccineName, group]) => (
            <section key={vaccineName}>
              <h2 className="mb-3 text-lg font-semibold text-gray-900">{vaccineName}</h2>
              <div className="space-y-3">
                {group
                  .sort((a, b) => a.doseNumber - b.doseNumber)
                  .map((r) => <RecordLineage key={r.id} record={r} />)}
              </div>
            </section>
          ))}

          {records.length === 0 && (
            <p className="py-10 text-center text-sm text-gray-500">Bạn chưa có bản ghi tiêm chủng nào.</p>
          )}
        </div>
      )}
    </div>
  )
}
