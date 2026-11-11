import type { ReactNode } from 'react'
import { Ban, Check, Clock, TriangleAlert, Package, Star, type LucideIcon } from 'lucide-react'
import type { VaccineBatchResponse } from '@/lib/types/batch'
import { formatDateVN } from '@/lib/utils/dateUtils'
import { todayLocal } from '@/lib/utils/validators'
import StatusBadge, { Badge } from './StatusBadge'

interface Props {
  batch: VaccineBatchResponse
  selectable?: boolean
  selected?: boolean
  onSelect?: (batch: VaccineBatchResponse) => void
  /** Earliest-expiry usable batch: "use this one first". */
  fefo?: boolean
  /** Radio group name when `selectable` (all cards in one group share it). */
  groupName?: string
  /** Extra action row pinned to the bottom of the card (e.g. a recall button). */
  footer?: ReactNode
}

const CARD_STYLE: Record<string, string> = {
  ACTIVE:   'border-gray-200 bg-white',
  EXPIRED:  'border-danger-line bg-danger-soft/40',
  RECALLED: 'border-danger-line bg-danger-soft/40',
  DEPLETED: 'border-gray-200 bg-gray-50',
}

const BAR_COLOR: Record<string, string> = {
  ACTIVE:   'bg-primary-600',
  EXPIRED:  'bg-danger',
  RECALLED: 'bg-gray-400',
  DEPLETED: 'bg-gray-400',
}

function Note({ Icon, className, children }: { Icon: LucideIcon; className: string; children: React.ReactNode }) {
  return (
    <p className={`flex items-start gap-2 text-base font-medium ${className}`}>
      <Icon size={18} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

// yyyy-mm-dd -> local midnight (new Date('yyyy-mm-dd') is UTC and can be a day off).
function localDay(d: string): number {
  const [y, m, day] = d.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, day).getTime()
}

export default function BatchCard({ batch, selectable, selected, onSelect, fefo, groupName = 'batch', footer }: Props) {
  // BE leaves past-expiry batches ACTIVE (C15): treat a past expiry date as EXPIRED here too.
  const pastExpiry = batch.expiryDate.slice(0, 10) < todayLocal()
  const status = batch.status === 'ACTIVE' && pastExpiry ? 'EXPIRED' : batch.status
  const unavailable = status !== 'ACTIVE' || batch.remaining === 0
  const pct = batch.quantity > 0 ? (batch.remaining / batch.quantity) * 100 : 0
  const daysLeft = Math.round((localDay(batch.expiryDate) - localDay(todayLocal())) / 86400000)
  const expiredSoon = status === 'ACTIVE' && daysLeft >= 0 && daysLeft <= 30
  const canSelect = !!selectable && !unavailable

  const body = (
    <div
      className={`flex h-full flex-col rounded-xl border p-4 lg:p-5 ${
        selected
          ? 'border-primary-600 bg-primary-50 outline outline-2 outline-primary-600'
          : (CARD_STYLE[status] ?? 'border-gray-200 bg-white')
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-lg font-semibold tabular-nums text-gray-900">Lô {batch.batchNumber}</p>
        <span className="flex flex-wrap items-center gap-2">
          {selected && <Badge label="Đã chọn" tone="info" Icon={Check} />}
          <StatusBadge status={status} />
        </span>
      </div>

      <p className="mt-1 text-base text-gray-900">{batch.vaccineName}</p>
      <p className="text-base text-gray-500">
        {[batch.manufacturerName, batch.supplierName ? `Nhà cung cấp: ${batch.supplierName}` : null]
          .filter(Boolean)
          .join(' · ')}
      </p>

      <div className="mt-3">
        <div className="flex items-center justify-between text-base">
          <span className="text-gray-500">Còn lại</span>
          <span className="font-semibold text-gray-900">
            {batch.remaining} / {batch.quantity} liều
          </span>
        </div>
        <div className="mt-1.5 h-2 w-full rounded-full bg-gray-200" aria-hidden="true">
          <div className={`h-2 rounded-full ${BAR_COLOR[status] ?? 'bg-gray-400'}`} style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-base">
        <span className="text-gray-500">Hạn dùng</span>
        <span className="flex flex-wrap items-center gap-2">
          <span className={`text-lg font-semibold ${status === 'EXPIRED' ? 'text-danger' : 'text-gray-900'}`}>
            {formatDateVN(batch.expiryDate)}
          </span>
          {expiredSoon && <Badge label="Sắp hết hạn" tone="warning" Icon={Clock} />}
        </span>
      </div>

      {(fefo && status === 'ACTIVE') || status !== 'ACTIVE' ? (
        <div className="mt-3 space-y-1 border-t border-gray-200 pt-3">
          {status === 'ACTIVE' && fefo && (
            <Note Icon={Star} className="text-primary-700">Hạn gần nhất, nên dùng lô này trước</Note>
          )}
          {status === 'EXPIRED' && (
            <Note Icon={TriangleAlert} className="text-danger">Đã hết hạn, không được sử dụng</Note>
          )}
          {status === 'RECALLED' && (
            <Note Icon={Ban} className="text-danger">
              Đã thu hồi, không được sử dụng
              {batch.recalledAt && <span className="font-normal"> (ngày {formatDateVN(batch.recalledAt)})</span>}
            </Note>
          )}
          {status === 'DEPLETED' && <Note Icon={Package} className="text-gray-700">Đã dùng hết</Note>}
        </div>
      ) : null}

      {footer && <div className="mt-auto pt-4">{footer}</div>}
    </div>
  )

  if (!selectable) return body

  // Selectable cards are a real radio group: keyboard (arrows), screen-reader state, 44px+ target.
  return (
    <label className={`block ${canSelect ? 'cursor-pointer' : 'cursor-not-allowed'}`}>
      <input
        type="radio"
        name={groupName}
        className="peer sr-only"
        checked={!!selected}
        disabled={!canSelect}
        onChange={() => canSelect && onSelect?.(batch)}
      />
      <span className="block rounded-xl peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary-600">
        {body}
      </span>
    </label>
  )
}
