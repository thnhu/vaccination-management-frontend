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
        <div className="flex items-start justify-between">
          <span className="font-mono text-xs uppercase tracking-widest text-gray-400">
            RECORD #{record.id} · {isInvalid ? 'bản gốc' : record.replacesRecordId ? 'bản đính chính' : 'bản ghi'}
          </span>
          <StatusBadge status={record.status} />
        </div>

        {/* Vaccine + dose */}
        <div className="mt-3 flex items-start justify-between">
          <p className={`text-base font-bold ${isInvalid ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
            {record.vaccineName} · Mũi {record.doseNumber}
          </p>
          <p className={`text-sm ${isInvalid ? 'text-gray-400 line-through' : 'text-gray-600'}`}>
            {formatDateTimeVN(record.administeredAt)}
          </p>
        </div>

        {/* Batch + staff */}
        <p className={`mt-1 text-sm ${isInvalid ? 'text-gray-400 line-through' : ''}`}>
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
            <span className="font-mono text-xs text-gray-500">correction_reason: </span>
            <span className="text-xs text-gray-700">{record.correctionReason}</span>
          </div>
        )}

        {/* Immutability note */}
        {isInvalid && (
          <p className="mt-3 text-xs text-gray-400">
            🔒 Nội dung bất biến — chỉ chuyển VALID → INVALID
          </p>
        )}

        {/* Correction note */}
        {!isInvalid && record.replacesRecordId && (
          <p className="mt-3 text-xs text-gray-500">
            ↳ created_by tự ghi nhận · bản gốc #{record.replacesRecordId} vẫn được lưu vĩnh viễn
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
