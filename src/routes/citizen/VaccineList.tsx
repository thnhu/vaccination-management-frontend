import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAllVaccines } from '@/lib/api/vaccines'
import type { VaccineSummary } from '@/lib/types/vaccine'
import type { VaccineCategory } from '@/lib/types/enums'

const FILTERS: { label: string; value: VaccineCategory | 'ALL' }[] = [
  { label: 'Tất cả',            value: 'ALL' },
  { label: 'Trẻ em',            value: 'CHILD' },
  { label: 'Người lớn',         value: 'ADULT' },
  { label: 'Phụ nữ mang thai',  value: 'PREGNANT_WOMEN' },
  { label: 'Người cao tuổi',    value: 'ELDERLY' },
  { label: 'Mọi lứa tuổi',      value: 'ALL_AGES' },
]

const CATEGORY_BADGE: Record<VaccineCategory, { dot: string; pill: string; label: string }> = {
  CHILD:           { dot: 'bg-blue-500',  pill: 'bg-blue-50 text-blue-700',   label: 'Trẻ em' },
  ADULT:           { dot: 'bg-gray-400',  pill: 'bg-gray-100 text-gray-600',  label: 'Người lớn' },
  PREGNANT_WOMEN:  { dot: 'bg-rose-400',  pill: 'bg-rose-50 text-rose-700',   label: 'Phụ nữ mang thai' },
  ELDERLY:         { dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-700', label: 'Người cao tuổi' },
  ALL_AGES:        { dot: 'bg-green-500', pill: 'bg-green-50 text-green-700', label: 'Mọi lứa tuổi' },
}

function CategoryBadge({ category }: { category: VaccineCategory }) {
  const cfg = CATEGORY_BADGE[category]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${cfg.pill}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  )
}

export default function VaccineList() {
  const navigate = useNavigate()
  const [vaccines, setVaccines] = useState<VaccineSummary[]>([])
  const [filter, setFilter] = useState<VaccineCategory | 'ALL'>('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getAllVaccines()
      .then(setVaccines)
      .catch(() => setError('Không thể tải danh sách vaccine. Vui lòng thử lại.'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = filter === 'ALL'
    ? vaccines.filter((v) => v.active)
    : vaccines.filter((v) => v.active && v.category === filter)

  return (
    <div>
      {/* Header */}
      <p className="text-xs font-semibold uppercase tracking-widest text-primary-600">
        Sổ tiêm chủng
      </p>
      <h1 className="mt-1 text-3xl font-bold text-gray-900">
        Chọn vắc xin để đặt lịch
      </h1>

      {/* Filter pills */}
      <div className="mt-6">
        <p className="mb-3 text-sm text-gray-500">Lọc theo nhóm đối tượng</p>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                filter === value
                  ? 'border-primary-600 bg-primary-600 text-white'
                  : 'border-gray-300 bg-white text-gray-600 hover:border-gray-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Divider + count */}
      <div className="mt-6 border-t border-gray-200 pt-5">
        {!loading && !error && (
          <p className="mb-4 text-sm text-gray-500">
            Có <span className="font-semibold text-gray-900">{filtered.length}</span> loại vắc xin
          </p>
        )}

        {/* States */}
        {loading && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-20 animate-pulse rounded-xl bg-gray-100" />
            ))}
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        {/* Vaccine grid */}
        {!loading && !error && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filtered.map((vaccine) => (
              <button
                key={vaccine.id}
                onClick={() => navigate(`/citizen/book?vaccineId=${vaccine.id}`)}
                className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-5 py-4 text-left transition hover:border-primary-300 hover:shadow-sm"
              >
                <div>
                  <p className="font-semibold text-gray-900">{vaccine.name}</p>
                  <div className="mt-1.5">
                    <CategoryBadge category={vaccine.category} />
                  </div>
                </div>
                <div className="ml-4 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                  ›
                </div>
              </button>
            ))}

            {filtered.length === 0 && (
              <p className="col-span-2 py-10 text-center text-sm text-gray-400">
                Không có vaccine nào cho nhóm đối tượng này.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
