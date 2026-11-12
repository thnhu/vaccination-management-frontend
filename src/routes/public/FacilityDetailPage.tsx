import { useMetaDescription } from '@/lib/hooks/useMetaDescription'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { CalendarPlus, ChevronRight, Info, TriangleAlert } from 'lucide-react'
import { getFacility, getFacilityVaccines, type FacilityResponse } from '@/lib/api/facilities'
import type { FacilityVaccine } from '@/lib/types/vaccine'
import { CATEGORY } from '@/components/domain/vaccineCategory'
import { Badge } from '@/components/domain/StatusBadge'
import FacilityInfo from '@/components/domain/FacilityInfo'
import { formatPriceRange } from '@/lib/utils/catalogFormat'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'
import EmptyState from '@/components/ui/EmptyState'

const container = 'mx-auto w-full max-w-[70rem] px-4 py-8 md:px-8 lg:py-10'
const card = 'rounded-xl border border-gray-200 bg-white p-4 lg:p-6'
const sectionTitle = 'text-xl font-semibold text-gray-900 lg:text-2xl'
const textLink = 'inline-flex min-h-11 items-center font-semibold text-primary-600 hover:underline'
const secondaryBtn =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-gray-400 bg-white px-4 text-base font-semibold text-gray-700 hover:bg-gray-100'

type Load =
  | { state: 'loading' }
  | { state: 'notFound' }
  | { state: 'error' }
  | { state: 'ok'; facility: FacilityResponse }

/** null = loading; 'unavailable' = the BE has no such endpoint (older BE) or it failed. */
type Vaccines = FacilityVaccine[] | 'unavailable' | null

/** Public detail of one facility: contact, opening hours, directions, and the vaccines it can give today with prices. */
export default function FacilityDetailPage() {
  const { id } = useParams()
  // BE answers a non-numeric id with 500 (C11/C12), so treat it as "not found" before calling.
  const facilityId = /^\d+$/.test(id ?? '') ? Number(id) : null
  const [reloadKey, setReloadKey] = useState(0)
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  const [vaccines, setVaccines] = useState<Vaccines>(null)

  useEffect(() => {
    if (facilityId === null) {
      setLoad({ state: 'notFound' })
      return
    }
    let cancelled = false
    setLoad({ state: 'loading' })
    setVaccines(null)
    getFacility(facilityId)
      .then((facility) => { if (!cancelled) setLoad({ state: 'ok', facility }) })
      .catch((err) => {
        if (cancelled) return
        setLoad({ state: isAxiosError(err) && err.response?.status === 404 ? 'notFound' : 'error' })
      })
    getFacilityVaccines(facilityId)
      .then((list) => { if (!cancelled) setVaccines(list) })
      // Older BE has no such endpoint (and answers unknown paths with 500, C12): hide the block.
      .catch(() => { if (!cancelled) setVaccines('unavailable') })
    return () => { cancelled = true }
  }, [facilityId, reloadKey])

  useEffect(() => {
    document.title =
      load.state === 'ok' ? `${load.facility.name} – Sổ Tiêm Chủng`
      : load.state === 'notFound' ? 'Không tìm thấy cơ sở – Sổ Tiêm Chủng'
      : 'Cơ sở tiêm chủng – Sổ Tiêm Chủng'
  }, [load])

  const ok = load.state === 'ok' ? load.facility : null
  useMetaDescription(ok ? `${ok.name}: địa chỉ, giờ mở cửa, số điện thoại và các vắc xin đang có kèm giá.` : undefined)

  return (
    <div className={container}>
      <nav aria-label="Đường dẫn">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-gray-500">
          <li><Link to="/" className="inline-flex min-h-11 items-center hover:underline">Trang chủ</Link></li>
          <li aria-hidden="true"><ChevronRight size={16} strokeWidth={1.75} /></li>
          <li><Link to="/facilities" className="inline-flex min-h-11 items-center hover:underline">Cơ sở tiêm chủng</Link></li>
          <li aria-hidden="true"><ChevronRight size={16} strokeWidth={1.75} /></li>
          <li aria-current="page" className="font-medium text-gray-900">{ok ? ok.name : 'Chi tiết cơ sở'}</li>
        </ol>
      </nav>

      {load.state === 'loading' && <div className="mt-6"><LoadingState label="Đang tải thông tin cơ sở…" rows={3} /></div>}

      {load.state === 'error' && (
        <>
          <h1 className="mt-4 text-2xl font-bold text-gray-900 lg:text-3xl">Cơ sở tiêm chủng</h1>
          <div className="mt-6">
            <ErrorBanner
              message="Không tải được thông tin cơ sở. Kiểm tra kết nối mạng rồi thử lại."
              onRetry={() => setReloadKey((k) => k + 1)}
            />
          </div>
        </>
      )}

      {load.state === 'notFound' && (
        <>
          <h1 className="mt-4 text-2xl font-bold text-gray-900 lg:text-3xl">Không tìm thấy cơ sở</h1>
          <div className="mt-6">
            <EmptyState title="Cơ sở này không có trong danh sách." hint="Đường dẫn có thể đã cũ hoặc bị gõ sai." />
            <Link to="/facilities" className={`${textLink} mt-3`}>Xem danh sách cơ sở</Link>
          </div>
        </>
      )}

      {ok && (
        <>
          <h1 className="mt-4 text-2xl font-bold text-gray-900 lg:text-3xl">{ok.name}</h1>

          {!ok.active && (
            <div role="status" className="mt-6 flex gap-3 rounded-xl border border-warning-line bg-warning-soft p-4 text-warning">
              <TriangleAlert size={20} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p className="text-base">
                Cơ sở này hiện không còn hoạt động nên không đặt lịch được.{' '}
                <Link to="/facilities" className="font-semibold underline">Xem các cơ sở khác</Link>
              </p>
            </div>
          )}

          <section aria-labelledby="fac-contact" className={`${card} mt-6`}>
            <h2 id="fac-contact" className="sr-only">Thông tin liên hệ</h2>
            <FacilityInfo facility={ok} headingLevel={3} hideName />
          </section>

          {ok.active && (
            <section aria-labelledby="fac-vaccines" className={`${card} mt-8`}>
              <h2 id="fac-vaccines" className={sectionTitle}>Vắc xin đang có</h2>
              {vaccines === 'unavailable' ? (
                <p className="mt-3 flex gap-2 text-base text-gray-500">
                  <Info size={20} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
                  Trang chưa hiển thị được danh sách vắc xin tại cơ sở này. Nên gọi cho cơ sở trước khi đến.
                </p>
              ) : vaccines === null ? (
                <div className="mt-4"><LoadingState label="Đang tải danh sách vắc xin…" rows={2} /></div>
              ) : vaccines.length === 0 ? (
                <div className="mt-4">
                  <EmptyState title="Hiện cơ sở này chưa có vắc xin sẵn sàng." hint="Hàng về sẽ hiện ở đây. Bạn có thể xem cơ sở khác." />
                </div>
              ) : (
                <>
                  <p className="mt-1 text-base text-gray-500">
                    {vaccines.length} loại vắc xin. Giá đã gồm khám sàng lọc và có thể thay đổi theo lô.
                  </p>
                  <ul className="mt-4 divide-y divide-gray-200">
                    {vaccines.map((v) => {
                      const { label, Icon } = CATEGORY[v.category]
                      const price = formatPriceRange(v.minPrice, v.maxPrice)
                      return (
                        <li key={v.vaccineId} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <h3 className="text-lg font-semibold text-gray-900">
                              <Link to={`/vaccines/${v.vaccineId}`} className="hover:underline">{v.vaccineName}</Link>
                            </h3>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <Badge label={label} tone="info" Icon={Icon} />
                              {v.totalDoses > 0 && <span className="text-base text-gray-500">{v.totalDoses} mũi</span>}
                            </div>
                          </div>
                          <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                            {price && <p className="text-lg font-semibold tabular-nums text-gray-900">{price}</p>}
                            <Link
                              to={`/citizen/book?vaccineId=${v.vaccineId}&facilityId=${ok.id}`}
                              className={secondaryBtn}
                            >
                              <CalendarPlus size={20} strokeWidth={1.75} aria-hidden="true" />
                              Đặt lịch tại đây{' '}
                              <span className="sr-only">để tiêm {v.vaccineName} tại {ok.name}</span>
                            </Link>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </>
              )}
            </section>
          )}

          <p className="mt-8 flex gap-2 text-sm text-gray-500">
            <Info size={18} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
            Thông tin chỉ để tham khảo. Nên gọi cho cơ sở trước khi đến.
          </p>
        </>
      )}
    </div>
  )
}
