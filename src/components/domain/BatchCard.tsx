import type { VaccineBatchResponse } from '@/lib/types/batch'
import { formatDateVN } from '@/lib/utils/dateUtils'
import StatusBadge from './StatusBadge'

interface Props {
  batch: VaccineBatchResponse
  selectable?: boolean
  selected?: boolean
  onSelect?: (batch: VaccineBatchResponse) => void
  fefo?: boolean
}

const CARD_STYLE: Record<string, string> = {
  ACTIVE:    'border-green-200 bg-green-50',
  EXPIRED:   'border-amber-200 bg-amber-50',
  RECALLED:  'border-red-200 bg-red-50',
  DEPLETED:  'border-gray-200 bg-gray-50',
}

const BAR_COLOR: Record<string, string> = {
  ACTIVE:    'bg-green-500',
  EXPIRED:   'bg-amber-400',
  RECALLED:  'bg-red-400',
  DEPLETED:  'bg-gray-300',
}

export default function BatchCard({ batch, selectable, selected, onSelect, fefo }: Props) {
  const unavailable = batch.status !== 'ACTIVE' || batch.remaining === 0
  const pct = batch.quantity > 0 ? (batch.remaining / batch.quantity) * 100 : 0
  const expiredSoon = batch.status === 'ACTIVE' && new Date(batch.expiryDate) <= new Date(Date.now() + 30 * 86400000)

  return (
    <div
      onClick={() => !unavailable && selectable && onSelect?.(batch)}
      className={`rounded-xl border p-5 transition-all
        ${CARD_STYLE[batch.status] ?? 'border-gray-200 bg-white'}
        ${selectable && !unavailable ? 'cursor-pointer hover:shadow-md' : ''}
        ${selectable && unavailable ? 'cursor-not-allowed opacity-60' : ''}
        ${selected ? 'ring-2 ring-blue-400 ring-offset-1' : ''}
      `}
    >
      {/* Header row */}
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs font-semibold uppercase tracking-wide text-gray-500">
          {batch.batchNumber}
        </span>
        <StatusBadge status={batch.status} />
      </div>

      {/* Vaccine info */}
      <div className="mt-3">
        <p className="text-lg font-bold text-gray-900">{batch.vaccineName}</p>
        <p className="text-sm text-gray-500">
          {[batch.manufacturerName, batch.supplierName ? `NCC: ${batch.supplierName}` : null]
            .filter(Boolean).join(' · ')}
        </p>
      </div>

      {/* Remaining */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>Còn lại</span>
          <span className="font-bold text-gray-900">{batch.remaining} / {batch.quantity}</span>
        </div>
        <div className="mt-1.5 h-1.5 w-full rounded-full bg-gray-200">
          <div
            className={`h-1.5 rounded-full transition-all ${BAR_COLOR[batch.status] ?? 'bg-gray-300'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Expiry */}
      <div className="mt-3 flex items-center justify-between text-sm text-gray-500">
        <span>Hạn dùng</span>
        <span className={`font-bold ${expiredSoon || batch.status === 'EXPIRED' ? 'text-red-500' : 'text-gray-900'}`}>
          {formatDateVN(batch.expiryDate)}
        </span>
      </div>

      {/* Footer message */}
      <div className="mt-4 border-t border-current/10 pt-3 text-xs">
        {batch.status === 'ACTIVE' && fefo && (
          <p className="font-medium text-green-700">↓ Ưu tiên FEFO — hạn gần nhất</p>
        )}
        {batch.status === 'EXPIRED' && (
          <p className="font-medium text-amber-700">⚠ Hết hạn — không được sử dụng</p>
        )}
        {batch.status === 'RECALLED' && (
          <>
            <p className="font-medium text-red-700">⊖ Đã thu hồi — chặn mọi quầy tiêm</p>
            {batch.recalledAt && (
              <p className="mt-1 font-mono text-red-500">
                recalled_by: {batch.facilityName} · {formatDateVN(batch.recalledAt)}
              </p>
            )}
          </>
        )}
        {batch.status === 'DEPLETED' && (
          <p className="text-gray-400">○ Đã dùng hết — remaining = 0</p>
        )}
      </div>
    </div>
  )
}
