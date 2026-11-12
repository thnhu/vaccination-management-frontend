import type { ReactNode } from 'react'
import { Clock, Star } from 'lucide-react'
import type { VaccineBatchResponse } from '@/lib/types/batch'
import { formatDateVN } from '@/lib/utils/dateUtils'
import { todayLocal } from '@/lib/utils/validators'
import StatusBadge, { Badge } from './StatusBadge'

const BAR_COLOR: Record<string, string> = {
  ACTIVE: 'bg-primary-600',
  EXPIRED: 'bg-danger',
  RECALLED: 'bg-gray-400',
  DEPLETED: 'bg-gray-400',
}

// yyyy-mm-dd -> local midnight (new Date('yyyy-mm-dd') is UTC and can be a day off).
function localDay(d: string): number {
  const [y, m, day] = d.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, day).getTime()
}

/**
 * Desktop table of vaccine batches (DESIGN.md §10). Same status rules as BatchCard:
 * BE leaves past-expiry batches ACTIVE (C15), so a past expiry date is shown as EXPIRED.
 */
export default function BatchTable({
  batches, caption, fefoId, renderAction, select,
}: {
  batches: VaccineBatchResponse[]
  caption: string
  /** Id of the earliest-expiry usable batch: "use this one first". */
  fefoId?: number
  /** Content of the last column (e.g. a recall button). Column is omitted when not given. */
  renderAction?: (b: VaccineBatchResponse) => ReactNode
  /** Adds a first radio column; the table is then a real radio group (arrow keys, screen-reader state). */
  select?: { name: string; selectedId?: number; onSelect: (b: VaccineBatchResponse) => void }
}) {
  const today = todayLocal()
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
      <table className="w-full text-left text-base">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-gray-50 text-sm text-gray-700">
          <tr>
            {select && <th scope="col" className="w-14 px-4 py-3 font-semibold"><span className="sr-only">Chọn</span></th>}
            <th scope="col" className="px-6 py-3 font-semibold">Số lô</th>
            <th scope="col" className="px-4 py-3 font-semibold">Vắc xin</th>
            <th scope="col" className="px-4 py-3 font-semibold">Nguồn gốc</th>
            <th scope="col" className="px-4 py-3 font-semibold">Còn lại</th>
            <th scope="col" className="px-4 py-3 font-semibold">Hạn dùng</th>
            <th scope="col" className="px-4 py-3 font-semibold">Tình trạng</th>
            {renderAction && <th scope="col" className="px-6 py-3 text-right font-semibold">Thao tác</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {batches.map((b) => {
            const status = b.status === 'ACTIVE' && b.expiryDate.slice(0, 10) < today ? 'EXPIRED' : b.status
            const pct = b.quantity > 0 ? Math.min(100, (b.remaining / b.quantity) * 100) : 0
            const daysLeft = Math.round((localDay(b.expiryDate) - localDay(today)) / 86400000)
            const soon = status === 'ACTIVE' && daysLeft >= 0 && daysLeft <= 30
            return (
              <tr
                key={b.id}
                className={`align-top ${select?.selectedId === b.id ? 'bg-primary-50' : 'hover:bg-gray-50'}`}
              >
                {select && (
                  <td className="px-4 py-3">
                    <input
                      type="radio"
                      name={select.name}
                      checked={select.selectedId === b.id}
                      onChange={() => select.onSelect(b)}
                      aria-label={`Chọn lô ${b.batchNumber}`}
                      className="h-5 w-5 accent-primary-600"
                    />
                  </td>
                )}
                <th scope="row" className="whitespace-nowrap px-6 py-3 font-semibold tabular-nums text-gray-900">{b.batchNumber}</th>
                <td className="px-4 py-3 text-gray-900">{b.vaccineName}</td>
                <td className="px-4 py-3 text-sm text-gray-700">
                  {b.manufacturerName && <span className="block">{b.manufacturerName}</span>}
                  {b.supplierName && <span className="block">NCC: {b.supplierName}</span>}
                  {!b.manufacturerName && !b.supplierName && <span aria-label="Không có thông tin">—</span>}
                </td>
                <td className="min-w-40 px-4 py-3">
                  <span className="whitespace-nowrap font-semibold tabular-nums text-gray-900">
                    {b.remaining} / {b.quantity} <span className="font-normal text-gray-700">liều</span>
                  </span>
                  <span className="mt-1.5 block h-1.5 w-full rounded-full bg-gray-200" aria-hidden="true">
                    <span className={`block h-1.5 rounded-full ${BAR_COLOR[status] ?? 'bg-gray-400'}`} style={{ width: `${pct}%` }} />
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`whitespace-nowrap font-semibold tabular-nums ${status === 'EXPIRED' ? 'text-danger' : 'text-gray-900'}`}>
                    {formatDateVN(b.expiryDate)}
                  </span>
                  {soon && <Badge label="Sắp hết hạn" tone="warning" Icon={Clock} className="mt-1 flex w-fit" />}
                  {fefoId === b.id && status === 'ACTIVE' && <Badge label="Dùng trước" tone="info" Icon={Star} className="mt-1 flex w-fit" />}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={status} />
                  {status === 'RECALLED' && b.recalledAt && (
                    <span className="mt-1 block text-sm text-gray-700">Ngày {formatDateVN(b.recalledAt)}</span>
                  )}
                </td>
                {renderAction && <td className="px-6 py-3 text-right">{renderAction(b)}</td>}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
