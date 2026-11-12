import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Ban, Building2, CheckCircle2, ChevronRight, Clock, Package, Pill, TriangleAlert, type LucideIcon } from 'lucide-react'
import { getAllFacilities, type FacilityResponse } from '@/lib/api/facilities'
import { getAllVaccines } from '@/lib/api/vaccines'
import { getFacilityBatches } from '@/lib/api/batches'
import type { VaccineSummary } from '@/lib/types/vaccine'
import type { VaccineBatchResponse } from '@/lib/types/batch'
import { formatDateVN, isExpiringSoon } from '@/lib/utils/dateUtils'
import { todayLocal } from '@/lib/utils/validators'
import { Badge } from '@/components/domain/StatusBadge'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'

type Tone = 'neutral' | 'warning' | 'danger'
type Kind = 'expired' | 'expiring' | 'recalled'

const TILE_TONE: Record<Tone, string> = {
  neutral: 'border-gray-200 bg-white',
  warning: 'border-warning-line bg-warning-soft',
  danger: 'border-danger-line bg-danger-soft',
}
const TILE_TEXT: Record<Tone, string> = {
  neutral: 'text-gray-900',
  warning: 'text-warning',
  danger: 'text-danger',
}

function Tile({
  Icon, value, label, tone = 'neutral', to,
}: { Icon: LucideIcon; value: number; label: string; tone?: Tone; to?: string }) {
  const body = (
    <>
      <span className="flex items-start justify-between gap-2">
        <span className={`flex items-start gap-2 text-sm font-medium ${tone === 'neutral' ? 'text-gray-500' : TILE_TEXT[tone]}`}>
          <Icon size={18} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
        {to && <ChevronRight size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-gray-500" aria-hidden="true" />}
      </span>
      <span className={`mt-2 block text-3xl font-bold tabular-nums ${TILE_TEXT[tone]}`}>{value}</span>
    </>
  )
  const cls = `block rounded-xl border p-5 ${TILE_TONE[tone]}`
  return to ? (
    <Link to={to} className={`${cls} hover:border-primary-600 focus-visible:outline-offset-2`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}

function daysBetween(fromIso: string, toIso: string): number {
  const f = fromIso.slice(0, 10).split('-').map(Number)
  const t = toIso.slice(0, 10).split('-').map(Number)
  return Math.round((new Date(t[0], t[1] - 1, t[2]).getTime() - new Date(f[0], f[1] - 1, f[2]).getTime()) / 86400000)
}

/** Status cell: badge (icon + word + colour) with the day count beside it. The date has its own column. */
function StatusCell({ b, kind, today }: { b: VaccineBatchResponse; kind: Kind; today: string }) {
  if (kind === 'recalled') {
    return <Badge label="Đã thu hồi" tone="danger" Icon={Ban} />
  }
  const days = daysBetween(today, b.expiryDate)
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {kind === 'expired' ? (
        <Badge label="Quá hạn" tone="danger" Icon={TriangleAlert} />
      ) : (
        <Badge label="Sắp hết hạn" tone="warning" Icon={Clock} />
      )}
      <span className="whitespace-nowrap text-sm text-gray-700">{kind === 'expired' ? `${-days} ngày` : `còn ${days} ngày`}</span>
    </div>
  )
}

function BatchSection({
  id, title, hint, Icon, danger, kind, items, today,
}: {
  id: string; title: string; hint: string; Icon: LucideIcon; danger: boolean; kind: Kind
  items: VaccineBatchResponse[]; today: string
}) {
  return (
    <section aria-labelledby={id} className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id={id} className={`flex items-center gap-2 text-xl font-semibold ${danger ? 'text-danger' : 'text-gray-900'}`}>
            <Icon size={22} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
            {title} ({items.length})
          </h2>
          <p className="mt-0.5 text-base text-gray-500">{hint}</p>
        </div>
        <Link to="/admin/inventory" className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary-600 hover:underline">
          Xem trong Tồn kho
          <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-3 overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-base">
          <caption className="sr-only">{title}</caption>
          <thead className="border-b border-gray-200 bg-gray-50 text-sm text-gray-700">
            <tr>
              <th scope="col" className="px-6 py-3 font-semibold">Vắc xin</th>
              <th scope="col" className="px-4 py-3 font-semibold">Lô</th>
              <th scope="col" className="px-4 py-3 font-semibold">Cơ sở</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Tồn kho (liều)</th>
              <th scope="col" className="px-4 py-3 font-semibold">Hạn dùng</th>
              <th scope="col" className="px-6 py-3 font-semibold">Tình trạng</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {items.map((b) => (
              <tr key={b.id} className="hover:bg-gray-50">
                <th scope="row" className="px-6 py-3 font-semibold text-gray-900">{b.vaccineName}</th>
                <td className="whitespace-nowrap px-4 py-3 tabular-nums text-gray-900">{b.batchNumber}</td>
                <td className="px-4 py-3 text-gray-700">{b.facilityName}</td>
                <td className="px-4 py-3 text-right tabular-nums text-gray-900">{b.remaining}</td>
                <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-gray-900">{formatDateVN(b.expiryDate)}</td>
                <td className="px-6 py-3"><StatusCell b={b} kind={kind} today={today} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default function Overview() {
  const [facilities, setFacilities] = useState<FacilityResponse[]>([])
  const [vaccines, setVaccines] = useState<VaccineSummary[]>([])
  const [batches, setBatches] = useState<VaccineBatchResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [missingFacilities, setMissingFacilities] = useState(0)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    document.title = 'Tổng quan – Sổ Tiêm Chủng'
  }, [])

  useEffect(() => {
    setLoading(true)
    setError('')
    Promise.all([getAllFacilities(), getAllVaccines()])
      .then(async ([f, v]) => {
        setFacilities(f)
        setVaccines(v)
        const active = f.filter((x) => x.active)
        let failed = 0
        const all = await Promise.all(
          active.map((x) =>
            getFacilityBatches(x.id).catch(() => {
              failed += 1
              return [] as VaccineBatchResponse[]
            }),
          ),
        )
        setMissingFacilities(failed)
        setBatches(all.flat())
      })
      .catch(() => setError('Không tải được số liệu tổng quan. Kiểm tra kết nối mạng rồi thử lại.'))
      .finally(() => setLoading(false))
  }, [reloadKey])

  const today = todayLocal()
  const activeFacilities = facilities.filter((f) => f.active).length
  const activeVaccines = vaccines.filter((v) => v.active).length
  const activeBatches = batches.filter((b) => b.status === 'ACTIVE')
  // BE leaves past-expiry batches ACTIVE (C15): separate them from "expiring soon" so they are not mistaken for usable stock.
  const expired = activeBatches
    .filter((b) => b.expiryDate.slice(0, 10) < today)
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate)) // longest overdue first
  const expiringSoon = activeBatches
    .filter((b) => b.expiryDate.slice(0, 10) >= today && isExpiringSoon(b.expiryDate))
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
  const recalled = batches.filter((b) => b.status === 'RECALLED')
  const noAlerts = expired.length === 0 && expiringSoon.length === 0 && recalled.length === 0
  const partial = missingFacilities > 0 ? ' (chưa đầy đủ)' : ''

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">Tổng quan</h1>
      <p className="mt-1 text-base text-gray-500">Tồn kho, lô cần chú ý và cơ sở đang hoạt động.</p>

      {loading && (
        <div className="mt-5">
          <LoadingState label="Đang tải số liệu…" rows={2} />
        </div>
      )}

      {error && (
        <div className="mt-5">
          <ErrorBanner message={error} onRetry={() => setReloadKey((k) => k + 1)} />
        </div>
      )}

      {!loading && !error && (
        <>
          {missingFacilities > 0 && (
            <div role="alert" className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-warning-line bg-warning-soft p-4 text-base text-gray-900">
              <p className="flex items-start gap-3">
                <TriangleAlert size={22} strokeWidth={1.75} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
                <span>
                  <span className="font-semibold text-warning">Số liệu lô chưa đầy đủ.</span> Không tải được danh sách lô của{' '}
                  {missingFacilities} cơ sở.
                </span>
              </p>
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 font-semibold text-primary-600 underline"
              >
                Thử lại
              </button>
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">
            {expired.length > 0 && (
              <Tile Icon={TriangleAlert} value={expired.length} label={`Lô đã quá hạn${partial}`} tone="danger" to="/admin/inventory" />
            )}
            <Tile Icon={Pill} value={activeVaccines} label="Vắc xin đang cung cấp" to="/admin/vaccines" />
            <Tile Icon={Building2} value={activeFacilities} label="Cơ sở đang hoạt động" />
            <Tile Icon={Package} value={activeBatches.length - expired.length} label={`Lô còn dùng được${partial}`} to="/admin/inventory" />
            <Tile
              Icon={Clock}
              value={expiringSoon.length}
              label={`Lô sắp hết hạn (30 ngày)${partial}`}
              tone={expiringSoon.length > 0 ? 'warning' : 'neutral'}
            />
          </div>

          {noAlerts && (
            <p role="status" className="mt-8 flex items-center gap-2 rounded-xl border border-success-line bg-success-soft px-4 py-3 text-base font-medium text-success">
              <CheckCircle2 size={20} strokeWidth={1.75} aria-hidden="true" />
              Không có lô nào cần chú ý.
            </p>
          )}

          {expired.length > 0 && (
            <BatchSection
              id="ov-expired"
              title="Lô đã quá hạn"
              hint="Không dùng để tiêm. Hệ thống chưa tự chuyển các lô này sang “Hết hạn”. Lô quá hạn lâu nhất ở trên cùng."
              Icon={TriangleAlert}
              danger
              kind="expired"
              items={expired}
              today={today}
            />
          )}

          {expiringSoon.length > 0 && (
            <BatchSection
              id="ov-expiring"
              title="Lô sắp hết hạn"
              hint="Nên dùng các lô này trước. Sắp xếp theo hạn gần nhất."
              Icon={Clock}
              danger={false}
              kind="expiring"
              items={expiringSoon}
              today={today}
            />
          )}

          {recalled.length > 0 && (
            <BatchSection
              id="ov-recalled"
              title="Lô đã thu hồi"
              hint="Chặn dùng ở mọi quầy tiêm."
              Icon={Ban}
              danger
              kind="recalled"
              items={recalled}
              today={today}
            />
          )}
        </>
      )}
    </div>
  )
}
