import type { AppointmentStatusHistory } from '@/lib/types/appointment'
import { formatDateTimeVN } from '@/lib/utils/dateUtils'
import StatusBadge from './StatusBadge'

interface Props {
  appointmentId?: number
  createdAt?: string
  history: AppointmentStatusHistory[]
}

const DOT_COLOR: Record<string, string> = {
  VACCINATED: 'bg-green-500 border-green-500',
  CANCELLED:  'bg-gray-400 border-gray-400',
  NO_SHOW:    'bg-amber-500 border-amber-500',
}

export default function StatusHistoryTimeline({ appointmentId, createdAt, history }: Props) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      {appointmentId && (
        <p className="mb-4 font-mono text-xs uppercase tracking-widest text-gray-500">
          APPOINTMENT #{appointmentId}{history.length > 0 ? ` · ${getLast(history)}` : ''}
        </p>
      )}

      <ol className="relative space-y-5 border-l border-gray-200 pl-6">
        {/* Creation entry */}
        {createdAt && (
          <li className="relative">
            <span className="absolute -left-[1.4375rem] flex h-4 w-4 items-center justify-center rounded-full border-2 border-gray-300 bg-white" />
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status="SCHEDULED" />
              <span className="text-sm text-gray-500">khởi tạo (created_at)</span>
            </div>
            <p className="mt-1 text-xs text-gray-500">{formatDateTimeVN(createdAt)}</p>
          </li>
        )}

        {/* Status change entries */}
        {history.map((item) => {
          const dotClass = DOT_COLOR[item.toStatus] ?? 'bg-gray-300 border-gray-300'
          return (
            <li key={item.id} className="relative">
              <span className={`absolute -left-[1.4375rem] flex h-4 w-4 items-center justify-center rounded-full border-2 ${dotClass}`} />
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={item.fromStatus} />
                <span className="text-gray-500">→</span>
                <StatusBadge status={item.toStatus} />
              </div>
              <p className="mt-1 text-sm font-semibold text-gray-700">
                bởi {item.changedByName}
              </p>
              {item.reason && (
                <div className="mt-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
                  <span className="font-mono text-xs text-gray-500">reason: </span>
                  <span className="text-xs text-gray-600">{item.reason}</span>
                </div>
              )}
              <p className="mt-1 text-xs text-gray-500">{formatDateTimeVN(item.changedAt)}</p>
            </li>
          )
        })}

        {history.length === 0 && !createdAt && (
          <li className="text-sm text-gray-500">Chưa có thay đổi trạng thái.</li>
        )}
      </ol>
    </div>
  )
}

function getLast(history: AppointmentStatusHistory[]): string {
  const last = history[history.length - 1]
  if (!last) return ''
  const labels: Record<string, string> = { VACCINATED: 'đã tiêm', CANCELLED: 'đã hủy', NO_SHOW: 'vắng mặt' }
  return labels[last.toStatus] ?? last.toStatus.toLowerCase()
}
