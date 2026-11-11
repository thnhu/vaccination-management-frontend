import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Baby, Check, ChevronRight, Heart, PersonStanding, Syringe, User, Users, type LucideIcon } from 'lucide-react'
import { getAllVaccines } from '@/lib/api/vaccines'
import type { VaccineSummary } from '@/lib/types/vaccine'
import type { VaccineCategory } from '@/lib/types/enums'
import { Badge } from '@/components/domain/StatusBadge'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'
import EmptyState from '@/components/ui/EmptyState'

const FILTERS: { label: string; value: VaccineCategory | 'ALL' }[] = [
  { label: 'Tất cả',            value: 'ALL' },
  { label: 'Trẻ em',            value: 'CHILD' },
  { label: 'Người lớn',         value: 'ADULT' },
  { label: 'Phụ nữ mang thai',  value: 'PREGNANT_WOMEN' },
  { label: 'Người cao tuổi',    value: 'ELDERLY' },
  { label: 'Mọi lứa tuổi',      value: 'ALL_AGES' },
]

// The target group is a label, not a status: one calm tone, distinguished by icon + text.
const CATEGORY: Record<VaccineCategory, { label: string; Icon: LucideIcon }> = {
  CHILD:          { label: 'Trẻ em',           Icon: Baby },
  ADULT:          { label: 'Người lớn',        Icon: User },
  PREGNANT_WOMEN: { label: 'Phụ nữ mang thai', Icon: Heart },
  ELDERLY:        { label: 'Người cao tuổi',   Icon: PersonStanding },
  ALL_AGES:       { label: 'Mọi lứa tuổi',     Icon: Users },
}

export default function VaccineList() {
  const [vaccines, setVaccines] = useState<VaccineSummary[]>([])
  const [filter, setFilter] = useState<VaccineCategory | 'ALL'>('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    document.title = 'Chọn vắc xin – Sổ Tiêm Chủng'
  }, [])

  useEffect(() => {
    setLoading(true)
    setError('')
    getAllVaccines()
      .then(setVaccines)
      .catch(() => setError('Không tải được danh sách vắc xin. Kiểm tra kết nối mạng rồi thử lại.'))
      .finally(() => setLoading(false))
  }, [reloadKey])

  const filtered = filter === 'ALL'
    ? vaccines.filter((v) => v.active)
    : vaccines.filter((v) => v.active && v.category === filter)

  // Only offer groups that actually have a vaccine, so a chip never leads to an empty list.
  const visibleFilters = FILTERS.filter(
    (f) => f.value === 'ALL' || f.value === filter || vaccines.some((v) => v.active && v.category === f.value),
  )

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">Chọn vắc xin để đặt lịch</h1>
      <p className="mt-2 text-base text-gray-500">Chọn một loại vắc xin để xem lịch trống và đặt lịch tiêm.</p>

      {/* Filter chips */}
      <div className="mt-6" role="group" aria-labelledby="vaccine-filter-label">
        <p id="vaccine-filter-label" className="mb-2 text-base font-medium text-gray-700">Lọc theo nhóm đối tượng</p>
        <div className="flex flex-wrap gap-2">
          {visibleFilters.map(({ label, value }) => {
            const selected = filter === value
            return (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                aria-pressed={selected}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-base font-medium transition-colors ${
                  selected
                    ? 'border-primary-600 bg-primary-600 text-white focus-visible:outline-primary-700'
                    : 'border-gray-400 bg-white text-gray-700 hover:bg-gray-100'
                }`}
              >
                {selected && <Check size={16} strokeWidth={2.25} aria-hidden="true" />}
                {label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-6 border-t border-gray-200 pt-5">
        {loading && <LoadingState label="Đang tải danh sách vắc xin…" rows={3} />}

        {error && <ErrorBanner message={error} onRetry={() => setReloadKey((k) => k + 1)} />}

        {!loading && !error && (
          <>
            {filtered.length > 0 && (
              <p className="mb-4 text-base text-gray-500">
                Có <span className="font-semibold text-gray-900">{filtered.length}</span> loại vắc xin
              </p>
            )}

            {filtered.length === 0 ? (
              <div>
                <EmptyState
                  title={filter === 'ALL' ? 'Hiện chưa có vắc xin nào.' : 'Không có vắc xin nào cho nhóm đối tượng này.'}
                  hint={filter === 'ALL' ? 'Vui lòng quay lại sau.' : 'Thử chọn nhóm khác hoặc xem tất cả.'}
                />
                {filter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setFilter('ALL')}
                    className="mt-3 inline-flex min-h-11 items-center font-semibold text-primary-600 hover:underline"
                  >
                    Xem tất cả vắc xin
                  </button>
                )}
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {filtered.map((vaccine) => {
                  const { label, Icon } = CATEGORY[vaccine.category]
                  return (
                    <li key={vaccine.id}>
                      <Link
                        to={`/citizen/book?vaccineId=${vaccine.id}`}
                        className="flex min-h-20 items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 hover:border-primary-600 hover:bg-primary-50 lg:p-5"
                      >
                        <span className="min-w-0">
                          <span className="flex items-center gap-2 text-lg font-semibold text-gray-900">
                            <Syringe size={20} strokeWidth={1.75} className="shrink-0 text-primary-600" aria-hidden="true" />
                            {vaccine.name}
                          </span>
                          <span className="mt-2 flex flex-wrap items-center gap-2">
                            <Badge label={label} tone="info" Icon={Icon} />
                            {vaccine.totalDoses > 0 && (
                              <span className="text-base text-gray-500">{vaccine.totalDoses} mũi</span>
                            )}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1 text-base font-semibold text-primary-600">
                          Đặt lịch
                          <ChevronRight size={20} strokeWidth={1.75} aria-hidden="true" />
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  )
}
