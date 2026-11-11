import { ChevronRight } from 'lucide-react'
import type { AppointmentStatusHistory } from '@/lib/types/appointment'
import { formatDateTimeVN } from '@/lib/utils/dateUtils'
import StatusBadge from './StatusBadge'

interface Props {
  createdAt?: string
  history: AppointmentStatusHistory[]
}

/** Status history of one appointment, oldest first. Each entry: from → to, who, why, when. */
export default function StatusHistoryTimeline({ createdAt, history }: Props) {
  if (history.length === 0 && !createdAt) {
    return <p className="text-base text-gray-500">Lịch hẹn chưa có thay đổi nào kể từ khi đặt.</p>
  }

  return (
    <ol aria-label="Lịch sử trạng thái" className="relative space-y-5 border-l-2 border-gray-200 pl-5">
      {createdAt && (
        <li className="relative">
          <span aria-hidden="true" className="absolute -left-[1.6875rem] top-1.5 h-3 w-3 rounded-full border-2 border-gray-400 bg-white" />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status="SCHEDULED" />
            <span className="text-sm text-gray-500">Lịch hẹn được tạo</span>
          </div>
          <p className="mt-1 text-sm text-gray-500">{formatDateTimeVN(createdAt)}</p>
        </li>
      )}

      {history.map((item) => (
        <li key={item.id} className="relative">
          <span aria-hidden="true" className="absolute -left-[1.6875rem] top-1.5 h-3 w-3 rounded-full border-2 border-primary-600 bg-primary-600" />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={item.fromStatus} />
            <ChevronRight size={16} strokeWidth={1.75} className="text-gray-500" aria-hidden="true" />
            <span className="sr-only">chuyển sang</span>
            <StatusBadge status={item.toStatus} />
          </div>
          <p className="mt-1 text-base text-gray-900">Cập nhật bởi {item.changedByName}</p>
          {item.reason && <p className="mt-0.5 text-base text-gray-700">Lý do: {item.reason}</p>}
          <time dateTime={item.changedAt} className="mt-0.5 block text-sm text-gray-500">{formatDateTimeVN(item.changedAt)}</time>
        </li>
      ))}

    </ol>
  )
}
