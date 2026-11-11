import { CalendarClock, CheckCircle2, History } from 'lucide-react'
import type { FacilityCapacityResponse } from '@/lib/api/facilities'
import { formatDateVN } from '@/lib/utils/dateUtils'
import { todayLocal } from '@/lib/utils/validators'
import { Badge } from './StatusBadge'

interface Props {
  entries: FacilityCapacityResponse[]
  currentId?: number
}

/** Capacity history, newest first. Each entry says in words whether it is in force, upcoming or earlier. */
export default function CapacityTimeline({ entries, currentId }: Props) {
  const sorted = [...entries].sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))
  const today = todayLocal()

  if (sorted.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 px-4 py-8 text-center">
        <p className="text-base font-semibold text-gray-700">Chưa có cấu hình công suất nào.</p>
        <p className="mt-1 text-sm text-gray-500">Thêm cấu hình đầu tiên ở phần bên dưới.</p>
      </div>
    )
  }

  return (
    <ol aria-label="Lịch sử cấu hình công suất" className="relative space-y-5 border-l-2 border-gray-200 pl-5">
      {sorted.map((entry) => {
        const isCurrent = entry.id === currentId
        const isFuture = entry.effectiveFrom.slice(0, 10) > today
        return (
          <li key={entry.id} className="relative">
            <span
              aria-hidden="true"
              className={`absolute -left-[1.6875rem] top-2 h-3 w-3 rounded-full border-2 ${
                isCurrent ? 'border-primary-600 bg-primary-600' : 'border-gray-400 bg-white'
              }`}
            />
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xl font-semibold text-gray-900">{entry.maxSlotsPerDay} lượt tiêm mỗi ngày</p>
              {isCurrent ? (
                <Badge label="Đang áp dụng" tone="success" Icon={CheckCircle2} />
              ) : isFuture ? (
                <Badge label="Sắp áp dụng" tone="info" Icon={CalendarClock} />
              ) : (
                <Badge label="Đã thay thế" tone="neutral" Icon={History} />
              )}
            </div>
            <p className="mt-0.5 text-base text-gray-700">Áp dụng từ ngày {formatDateVN(entry.effectiveFrom)}</p>
          </li>
        )
      })}
    </ol>
  )
}
