import type { FacilityCapacityResponse } from '@/lib/api/facilities'
import { formatDateVN } from '@/lib/utils/dateUtils'

interface Props {
  entries: FacilityCapacityResponse[]
  currentId?: number
}

export default function CapacityTimeline({ entries, currentId }: Props) {
  const sorted = [...entries].sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))

  if (sorted.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 px-5 py-8 text-center text-sm text-gray-500">
        Chưa có cấu hình công suất nào.
      </div>
    )
  }

  return (
    <ol className="relative space-y-5 border-l border-gray-200 pl-6">
      {sorted.map((entry) => {
        const isCurrent = entry.id === currentId
        const isFuture = new Date(entry.effectiveFrom) > new Date()
        return (
          <li key={entry.id} className="relative">
            <span
              className={`absolute -left-[1.4375rem] flex h-4 w-4 items-center justify-center rounded-full border-2 bg-white ${
                isCurrent ? 'border-primary-600' : 'border-gray-300'
              }`}
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-gray-900">
                {entry.maxSlotsPerDay} slot/ngày
              </span>
              {isCurrent && (
                <span className="rounded-full bg-primary-100 px-2 py-0.5 text-xs font-semibold text-primary-700">
                  Đang áp dụng
                </span>
              )}
              {isFuture && !isCurrent && (
                <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">
                  Sắp áp dụng
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-gray-500">
              effective_from: {formatDateVN(entry.effectiveFrom)}
            </p>
          </li>
        )
      })}
    </ol>
  )
}
