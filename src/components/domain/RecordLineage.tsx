import type { VaccinationRecordResponse } from '@/lib/types/record'
import { formatDateTimeVN } from '@/lib/utils/dateUtils'
import StatusBadge from './StatusBadge'
import ReactionChip from './ReactionChip'

interface Props {
  record: VaccinationRecordResponse
  replacedBy?: VaccinationRecordResponse
}

export default function RecordLineage({ record, replacedBy }: Props) {
  const isInvalid = record.status === 'INVALID'

  return (
    <div className="space-y-2">
      {/* Record card */}
      <div className={`rounded-xl border p-5 ${isInvalid ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'}`}>
        {/* Card header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <span className="font-mono text-xs uppercase tracking-widest text-gray-500">
            RECORD #{record.id} · {isInvalid ? 'bản gốc' : record.replacesRecordId ? 'bản đính chính' : 'bản ghi'}
          </span>
          <StatusBadge status={record.status} />
        </div>

        {/* Vaccine + dose */}
        <div className="mt-3 flex items-start justify-between">
          <p className={`text-base font-bold ${isInvalid ? 'text-gray-500 line-through' : 'text-gray-900'}`}>
            {record.vaccineName} · Mũi {record.doseNumber}
          </p>
          <p className={`text-sm ${isInvalid ? 'text-gray-500 line-through' : 'text-gray-600'}`}>
            {formatDateTimeVN(record.administeredAt)}
          </p>
        </div>

        {/* Batch + staff */}
        <p className={`mt-1 text-sm ${isInvalid ? 'text-gray-500 line-through' : ''}`}>
          Lô:{' '}
          <span className={`font-medium ${!isInvalid ? 'text-teal-700' : ''}`}>
            {record.batchNumber}
          </span>
          {' '}· {record.facilityName}
        </p>

        {/* Reactions */}
        {record.reactions.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {record.reactions.map((r) => <ReactionChip key={r.id} reaction={r} />)}
          </div>
        )}

        {/* Correction reason box */}
        {record.correctionReason && (
          <div className="mt-3 rounded-lg border border-red-200 bg-white px-3 py-2">
            <span className="font-mono text-xs text-gray-500">Lý do đính chính: </span>
            <span className="text-xs text-gray-700">{record.correctionReason}</span>
          </div>
        )}

        {/* Immutability note */}
        {isInvalid && (
          <p className="mt-3 text-xs text-gray-500">
            Bản ghi này đã bị vô hiệu hóa và không thể chỉnh sửa.
          </p>
        )}

        {/* Correction note */}
        {!isInvalid && record.replacesRecordId && (
          <p className="mt-3 text-xs text-gray-500">
            ↳ Thay thế bản ghi #{record.replacesRecordId} (bản gốc vẫn được lưu lại)
          </p>
        )}
      </div>

      {/* Lineage connector */}
      {replacedBy && (
        <>
          <p className="pl-2 font-mono text-xs text-teal-600">
            ↓ replaces_record_id: {record.id} · được thay thế bởi
          </p>
          <RecordLineage record={replacedBy} />
        </>
      )}
    </div>
  )
}
