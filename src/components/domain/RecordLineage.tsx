import { ArrowDown } from 'lucide-react'
import type { VaccinationRecordResponse } from '@/lib/types/record'
import { formatDateVN } from '@/lib/utils/dateUtils'
import StatusBadge from './StatusBadge'
import ReactionChip from './ReactionChip'

function timeVN(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
}

interface Props {
  record: VaccinationRecordResponse
  replacedBy?: VaccinationRecordResponse
}

/** One vaccination record as a "dose row" (DESIGN.md §6). Invalid records stay readable: badge + reason, no strike-through. */
export default function RecordLineage({ record, replacedBy }: Props) {
  const isInvalid = record.status === 'INVALID'
  const [dd, mm, yyyy] = formatDateVN(record.administeredAt).split('/')

  return (
    <div className="space-y-2">
      <article
        aria-label={`${record.vaccineName}, mũi ${record.doseNumber}, ngày ${formatDateVN(record.administeredAt)}${isInvalid ? ', đã vô hiệu' : ''}`}
        className={`rounded-xl border p-4 lg:p-6 ${isInvalid ? 'border-danger-line border-l-4 bg-danger-soft/40' : 'border-gray-200 bg-white'}`}
      >
        {/* Mobile: date + badge on one row, details below. Desktop: date | details | badge. */}
        <div className="grid grid-cols-[1fr_auto] items-start gap-x-4 gap-y-2 sm:grid-cols-[6rem_1fr_auto]">
          {/* No aria-label here (not allowed on <time>); the article's label already carries the full date. */}
          <time dateTime={record.administeredAt} className="block">
            <span className="block text-2xl font-bold leading-none text-gray-900">{dd}/{mm}</span>
            <span className="mt-1 block text-sm text-gray-500">{yyyy}</span>
          </time>

          <div className="col-span-2 row-start-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:row-start-1">
            <p className="text-lg font-semibold text-gray-900">
              {record.vaccineName} <span className="text-gray-700">· Mũi {record.doseNumber}</span>
            </p>
            <p className="mt-0.5 text-base text-gray-900">
              Lô <span className="text-lg font-semibold">{record.batchNumber}</span>
            </p>
            <p className="text-base text-gray-500">
              {record.facilityName} · lúc {timeVN(record.administeredAt)}
            </p>
            {isInvalid && (
              <p className="mt-2 text-base font-medium text-danger">
                Bản ghi này đã bị vô hiệu hóa và không thể chỉnh sửa. Bản gốc vẫn được lưu lại.
              </p>
            )}
          </div>

          <StatusBadge status={record.status} className="sm:col-start-3 sm:row-start-1" />
        </div>

        {record.reactions.length > 0 && (
          <div className="mt-4 border-t border-gray-200 pt-3">
            <p id={`reactions-${record.id}`} className="mb-2 text-base font-medium text-gray-900">
              Phản ứng sau tiêm{isInvalid && <span className="font-normal text-gray-700"> (theo bản ghi đã vô hiệu)</span>}
            </p>
            <ul aria-labelledby={`reactions-${record.id}`} className="flex flex-wrap gap-2">
              {record.reactions.map((r) => (
                <li key={r.id}>
                  <ReactionChip reaction={r} />
                </li>
              ))}
            </ul>
          </div>
        )}

        {record.correctionReason && (
          <p className="mt-4 border-l-4 border-gray-400 pl-3 text-base text-gray-700">
            <span className="font-medium text-gray-900">Lý do đính chính:</span> {record.correctionReason}
          </p>
        )}

        {!isInvalid && record.replacesRecordId && (
          <p className="mt-3 text-base text-gray-700">
            Bản ghi này thay thế bản ghi số {record.replacesRecordId}. Bản gốc vẫn được lưu lại.
          </p>
        )}
      </article>

      {replacedBy && (
        <>
          <p className="flex items-center gap-1.5 pl-2 text-base text-gray-700">
            <ArrowDown size={18} strokeWidth={1.75} aria-hidden="true" />
            Được thay thế bởi bản ghi sau
          </p>
          <RecordLineage record={replacedBy} />
        </>
      )}
    </div>
  )
}
