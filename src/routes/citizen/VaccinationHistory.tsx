import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarPlus, ChevronDown } from 'lucide-react'
import { getCitizenRecords } from '@/lib/api/records'
import type { VaccinationRecordResponse } from '@/lib/types/record'
import { useAuth } from '@/lib/auth/useAuth'
import RecordLineage from '@/components/domain/RecordLineage'
import EmptyState from '@/components/ui/EmptyState'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'

const primaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700'

interface VaccineGroup {
  vaccineId: number
  vaccineName: string
  valid: VaccinationRecordResponse[]
  voided: VaccinationRecordResponse[]
}

export default function VaccinationHistory() {
  const { userId } = useAuth()
  const [records, setRecords] = useState<VaccinationRecordResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    document.title = 'Sổ tiêm – Sổ Tiêm Chủng'
  }, [])

  useEffect(() => {
    if (!userId) return
    setLoading(true)
    setError('')
    getCitizenRecords(userId)
      .then(setRecords)
      .catch(() => setError('Không tải được sổ tiêm. Kiểm tra kết nối mạng rồi thử lại.'))
      .finally(() => setLoading(false))
  }, [userId, reloadKey])

  // Valid doses first (what the citizen cares about); voided records stay readable but folded away.
  const groups = useMemo(() => {
    const byId = new Map<number, VaccineGroup>()
    for (const r of records) {
      const g = byId.get(r.vaccineId) ?? { vaccineId: r.vaccineId, vaccineName: r.vaccineName, valid: [], voided: [] }
      ;(r.status === 'INVALID' ? g.voided : g.valid).push(r)
      byId.set(r.vaccineId, g)
    }
    const list = [...byId.values()]
    for (const g of list) {
      g.valid.sort((a, b) => a.doseNumber - b.doseNumber)
      g.voided.sort((a, b) => b.administeredAt.localeCompare(a.administeredAt))
    }
    return list.sort(
      (a, b) => Number(b.valid.length > 0) - Number(a.valid.length > 0) || a.vaccineName.localeCompare(b.vaccineName, 'vi'),
    )
  }, [records])

  const validCount = groups.reduce((n, g) => n + g.valid.length, 0)
  const voidedCount = groups.reduce((n, g) => n + g.voided.length, 0)
  const vaccineCount = groups.filter((g) => g.valid.length > 0).length

  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">Sổ tiêm</h1>
          <p className="mt-1 text-base text-gray-500">Các mũi tiêm của bạn, nhóm theo từng loại vắc xin.</p>
        </div>
        {!loading && !error && records.length > 0 && (
          <Link to="/citizen/vaccines" className={`${primaryBtn} w-full sm:w-auto`}>
            <CalendarPlus size={20} strokeWidth={1.75} aria-hidden="true" />
            Đặt lịch tiêm
          </Link>
        )}
      </div>

      <div className="mt-6">
        {loading && <LoadingState label="Đang tải sổ tiêm…" rows={3} />}

        {error && <ErrorBanner message={error} onRetry={() => setReloadKey((k) => k + 1)} />}

        {!loading && !error && records.length === 0 && (
          <div>
            <EmptyState title="Bạn chưa có mũi tiêm nào được ghi nhận." hint="Sau khi tiêm, bản ghi sẽ xuất hiện ở đây." />
            <Link to="/citizen/vaccines" className={`${primaryBtn} mt-4 w-full sm:w-auto`}>
              <CalendarPlus size={20} strokeWidth={1.75} aria-hidden="true" />
              Đặt lịch tiêm
            </Link>
          </div>
        )}

        {!loading && !error && records.length > 0 && (
          <>
            <p className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-gray-700 lg:px-6">
              <span className="text-lg font-semibold tabular-nums text-gray-900">{validCount}</span> mũi tiêm hợp lệ ·{' '}
              <span className="text-lg font-semibold tabular-nums text-gray-900">{vaccineCount}</span> loại vắc xin
              {voidedCount > 0 && <> · {voidedCount} bản ghi đã vô hiệu</>}
            </p>

            <div className="mt-8 space-y-10">
              {groups.map((g) => (
                <section key={g.vaccineId} aria-labelledby={`hist-${g.vaccineId}`}>
                  <h2 id={`hist-${g.vaccineId}`} className="text-xl font-semibold text-gray-900">
                    {g.vaccineName}{' '}
                    <span className="text-base font-normal text-gray-500">
                      · {g.valid.length > 0 ? `${g.valid.length} mũi hợp lệ` : 'chưa có mũi hợp lệ'}
                    </span>
                  </h2>

                  {g.valid.length > 0 && (
                    <div className="mt-3 space-y-3">
                      {g.valid.map((r) => <RecordLineage key={r.id} record={r} />)}
                    </div>
                  )}

                  {g.voided.length > 0 && (
                    <details className="group mt-3 rounded-xl border border-gray-200 bg-white">
                      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-base font-semibold text-gray-900 lg:px-6 [&::-webkit-details-marker]:hidden">
                        Bản ghi đã vô hiệu · {g.voided.length}
                        <ChevronDown size={20} strokeWidth={1.75} className="shrink-0 text-gray-500 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
                      </summary>
                      <div className="space-y-3 border-t border-gray-200 p-4 lg:p-6">
                        <p className="text-base text-gray-500">
                          Các bản ghi này đã được cơ sở tiêm đính chính. Bản gốc vẫn được lưu lại để tra cứu.
                        </p>
                        {g.voided.map((r) => <RecordLineage key={r.id} record={r} />)}
                      </div>
                    </details>
                  )}
                </section>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
