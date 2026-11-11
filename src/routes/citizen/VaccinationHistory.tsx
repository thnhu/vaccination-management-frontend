import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarPlus } from 'lucide-react'
import { getCitizenRecords } from '@/lib/api/records'
import type { VaccinationRecordResponse } from '@/lib/types/record'
import { useAuth } from '@/lib/auth/useAuth'
import RecordLineage from '@/components/domain/RecordLineage'
import EmptyState from '@/components/ui/EmptyState'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'

export default function VaccinationHistory() {
  const { userId } = useAuth()
  const [records, setRecords] = useState<VaccinationRecordResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    document.title = 'Sổ tiêm chủng – Sổ Tiêm Chủng'
  }, [])

  useEffect(() => {
    if (!userId) return
    setLoading(true)
    setError('')
    getCitizenRecords(userId)
      .then(setRecords)
      .catch(() => setError('Không tải được lịch sử tiêm chủng. Kiểm tra kết nối mạng rồi thử lại.'))
      .finally(() => setLoading(false))
  }, [userId, reloadKey])

  const byVaccine = records.reduce<Record<string, VaccinationRecordResponse[]>>((acc, r) => {
    (acc[r.vaccineName] ??= []).push(r)
    return acc
  }, {})

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">Lịch sử tiêm</h1>
      <p className="mt-1 text-base text-gray-500">Các mũi tiêm của bạn, nhóm theo từng loại vắc xin.</p>

      <div className="mt-6">
        {loading && <LoadingState label="Đang tải lịch sử tiêm…" rows={3} />}

        {error && <ErrorBanner message={error} onRetry={() => setReloadKey((k) => k + 1)} />}

        {!loading && !error && records.length === 0 && (
          <div>
            <EmptyState title="Bạn chưa có mũi tiêm nào được ghi nhận." hint="Sau khi tiêm, bản ghi sẽ xuất hiện ở đây." />
            <Link
              to="/citizen/vaccines"
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700 sm:w-auto"
            >
              <CalendarPlus size={20} strokeWidth={1.75} aria-hidden="true" />
              Đặt lịch tiêm
            </Link>
          </div>
        )}

        {!loading && !error && records.length > 0 && (
          <div className="space-y-8">
            {Object.entries(byVaccine).map(([vaccineName, group]) => (
              <section key={vaccineName} aria-labelledby={`hist-${group[0].vaccineId}`}>
                <h2 id={`hist-${group[0].vaccineId}`} className="mb-3 text-lg font-semibold text-gray-700">
                  {vaccineName}
                </h2>
                <div className="space-y-3">
                  {[...group]
                    .sort((a, b) => a.doseNumber - b.doseNumber)
                    .map((r) => <RecordLineage key={r.id} record={r} />)}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
