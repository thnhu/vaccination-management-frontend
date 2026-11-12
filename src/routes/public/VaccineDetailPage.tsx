import { useMetaDescription } from '@/lib/hooks/useMetaDescription'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { CalendarPlus, ChevronRight, Info, Syringe, TriangleAlert } from 'lucide-react'
import { getVaccine, getVaccineAvailability } from '@/lib/api/vaccines'
import type { VaccineAvailability, VaccineResponse } from '@/lib/types/vaccine'
import { useAuth } from '@/lib/auth/useAuth'
import { useFacilities } from '@/lib/hooks/useFacilities'
import { useVaccineCatalog } from '@/lib/hooks/useVaccineCatalog'
import { CATEGORY } from '@/components/domain/vaccineCategory'
import { Badge } from '@/components/domain/StatusBadge'
import VaccineCard from '@/components/domain/VaccineCard'
import FacilityInfo from '@/components/domain/FacilityInfo'
import RichText from '@/components/ui/RichText'
import { formatInterval, scheduleTimeline } from '@/lib/utils/doseSchedule'
import { formatAgeRange, formatPriceRange } from '@/lib/utils/catalogFormat'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'
import EmptyState from '@/components/ui/EmptyState'

const container = 'mx-auto w-full max-w-[70rem] px-4 py-8 md:px-8 lg:py-10'
const primaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700'
const secondaryBtn =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-gray-400 bg-white px-4 text-base font-semibold text-gray-700 hover:bg-gray-100'
const textLink = 'inline-flex min-h-11 items-center font-semibold text-primary-600 hover:underline'
const card = 'rounded-xl border border-gray-200 bg-white p-4 lg:p-6'
const sectionTitle = 'text-xl font-semibold text-gray-900 lg:text-2xl'
const subTitle = 'text-lg font-semibold text-gray-900'

/** Who a target group covers, used when the vaccine has no explicit age range. */
const GROUP_HINT: Record<VaccineResponse['category'], string> = {
  CHILD:          'Trẻ em',
  ADULT:          'Người lớn',
  PREGNANT_WOMEN: 'Phụ nữ mang thai hoặc chuẩn bị mang thai',
  ELDERLY:        'Người cao tuổi',
  ALL_AGES:       'Mọi lứa tuổi (nhân viên y tế sẽ xác nhận khi khám sàng lọc)',
}

// General guidance only — the same for every vaccine.
const BEFORE_AFTER = [
  'Mang theo căn cước công dân để nhân viên y tế đối chiếu với lịch hẹn.',
  'Báo cho nhân viên y tế nếu bạn đang sốt, đang mang thai, từng bị dị ứng hoặc phản ứng nặng sau tiêm.',
  'Sau khi tiêm, ở lại cơ sở khoảng 30 phút để được theo dõi.',
  'Về nhà, nếu có dấu hiệu bất thường như khó thở, sốt cao, phát ban toàn thân, hãy đến cơ sở y tế gần nhất.',
]

type Load =
  | { state: 'loading' }
  | { state: 'notFound' }
  | { state: 'error' }
  | { state: 'ok'; vaccine: VaccineResponse }

/** null = still loading; 'unavailable' = the BE has no availability API (older BE) or it failed. */
type Availability = VaccineAvailability[] | 'unavailable' | null

export default function VaccineDetailPage() {
  const { id } = useParams()
  // BE answers a non-numeric id with 500 (C11/C12), so treat it as "not found" before calling.
  const vaccineId = /^\d+$/.test(id ?? '') ? Number(id) : null
  const [reloadKey, setReloadKey] = useState(0)
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  const [availability, setAvailability] = useState<Availability>(null)

  useEffect(() => {
    if (vaccineId === null) {
      setLoad({ state: 'notFound' })
      return
    }
    let cancelled = false
    setLoad({ state: 'loading' })
    setAvailability(null)
    getVaccine(vaccineId)
      .then((vaccine) => { if (!cancelled) setLoad({ state: 'ok', vaccine }) })
      .catch((err) => {
        if (cancelled) return
        setLoad({ state: isAxiosError(err) && err.response?.status === 404 ? 'notFound' : 'error' })
      })
    getVaccineAvailability(vaccineId)
      .then((list) => { if (!cancelled) setAvailability(list) })
      // Older BE has no such endpoint (and answers unknown paths with 500, C12): fall back quietly.
      .catch(() => { if (!cancelled) setAvailability('unavailable') })
    return () => { cancelled = true }
  }, [vaccineId, reloadKey])

  const v = load.state === 'ok' ? load.vaccine : null
  useMetaDescription(v ? v.description || `Vắc xin ${v.name}: bệnh phòng ngừa, đối tượng, phác đồ, nơi tiêm và giá tham khảo.` : undefined)

  useEffect(() => {
    document.title =
      load.state === 'ok' ? `${load.vaccine.name} – Sổ Tiêm Chủng`
      : load.state === 'notFound' ? 'Không tìm thấy vắc xin – Sổ Tiêm Chủng'
      : 'Thông tin vắc xin – Sổ Tiêm Chủng'
  }, [load])

  return (
    <div className={container}>
      <Breadcrumb current={load.state === 'ok' ? load.vaccine.name : 'Thông tin vắc xin'} />

      {load.state === 'loading' && (
        <div className="mt-6"><LoadingState label="Đang tải thông tin vắc xin…" rows={3} /></div>
      )}

      {load.state === 'error' && (
        <>
          <h1 className="mt-4 text-2xl font-bold text-gray-900 lg:text-3xl">Thông tin vắc xin</h1>
          <div className="mt-6">
            <ErrorBanner
              message="Không tải được thông tin vắc xin. Kiểm tra kết nối mạng rồi thử lại."
              onRetry={() => setReloadKey((k) => k + 1)}
            />
          </div>
        </>
      )}

      {load.state === 'notFound' && (
        <>
          <h1 className="mt-4 text-2xl font-bold text-gray-900 lg:text-3xl">Không tìm thấy vắc xin</h1>
          <div className="mt-6">
            <EmptyState title="Vắc xin này không có trong danh mục." hint="Đường dẫn có thể đã cũ hoặc bị gõ sai." />
            <Link to="/vaccines" className={`${textLink} mt-3`}>Xem danh mục vắc xin</Link>
          </div>
        </>
      )}

      {load.state === 'ok' && <VaccineDetail vaccine={load.vaccine} availability={availability} />}
    </div>
  )
}

function Breadcrumb({ current }: { current: string }) {
  return (
    <nav aria-label="Đường dẫn">
      <ol className="flex flex-wrap items-center gap-1 text-sm text-gray-500">
        <li><Link to="/" className="inline-flex min-h-11 items-center hover:underline">Trang chủ</Link></li>
        <li aria-hidden="true"><ChevronRight size={16} strokeWidth={1.75} /></li>
        <li><Link to="/vaccines" className="inline-flex min-h-11 items-center hover:underline">Danh mục vắc xin</Link></li>
        <li aria-hidden="true"><ChevronRight size={16} strokeWidth={1.75} /></li>
        <li aria-current="page" className="font-medium text-gray-900">{current}</li>
      </ol>
    </nav>
  )
}

function VaccineDetail({ vaccine, availability }: { vaccine: VaccineResponse; availability: Availability }) {
  const { isAuthenticated, role } = useAuth()
  const isCitizen = isAuthenticated && role === 'CITIZEN'
  const { label, Icon } = CATEGORY[vaccine.category]
  const timeline = scheduleTimeline(vaccine.doseSchedules)
  const doses = vaccine.totalDoses || timeline.length
  const diseaseNames = vaccine.diseases.map((d) => d.name).join(', ')
  const bookHref = `/citizen/book?vaccineId=${vaccine.id}`
  const ageText = formatAgeRange(vaccine.minAgeMonths, vaccine.maxAgeMonths)
  const origin = [vaccine.manufacturerName, vaccine.countryOfOrigin].filter(Boolean).join(' – ')

  // Overall price range across every facility that has it today.
  const overallPrice = Array.isArray(availability) && availability.length > 0
    ? formatPriceRange(
        Math.min(...availability.map((a) => a.minPrice ?? Infinity).filter(Number.isFinite)),
        Math.max(...availability.map((a) => a.maxPrice ?? -Infinity).filter(Number.isFinite)),
      )
    : null

  // "Thông tin vắc xin" sub-sections, in VNVC's order; only the ones with content are shown.
  const infoBlocks = [
    { title: 'Nguồn gốc', text: origin || null },
    { title: 'Đường tiêm', text: vaccine.route },
    { title: 'Chống chỉ định', text: vaccine.contraindications },
    { title: 'Thận trọng khi sử dụng', text: vaccine.precautions },
    { title: 'Tương tác thuốc', text: vaccine.interactions },
    { title: 'Tác dụng không mong muốn', text: vaccine.sideEffects },
    { title: 'Bảo quản', text: vaccine.storage },
  ].filter((b): b is { title: string; text: string } => !!b.text)
  const hasMedicalContent = !!vaccine.description || infoBlocks.length > 0

  const toc = [
    { id: 'thong-tin', label: 'Thông tin vắc xin' },
    { id: 'doi-tuong', label: 'Đối tượng' },
    { id: 'phac-do', label: 'Phác đồ, lịch tiêm' },
    { id: 'noi-tiem', label: 'Nơi tiêm và giá' },
    { id: 'luu-y', label: 'Trước và sau khi tiêm' },
  ]

  return (
    <>
      {/* Header */}
      <div className="mt-4">
        <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">
          Vắc xin {vaccine.name}{vaccine.countryOfOrigin ? ` (${vaccine.countryOfOrigin})` : ''}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge label={label} tone="info" Icon={Icon} />
          {doses > 0 && <span className="text-base text-gray-500">{doses} mũi</span>}
        </div>
        {diseaseNames && <p className="mt-3 text-lg text-gray-700">Phòng bệnh: <span className="font-semibold text-gray-900">{diseaseNames}</span></p>}
        {/* On narrow screens the booking panel sits below the content, so offer the action up here too. */}
        {vaccine.active && (
          <Link to={bookHref} className={`${primaryBtn} mt-5 w-full sm:w-auto lg:hidden`}>
            <CalendarPlus size={20} strokeWidth={1.75} aria-hidden="true" />
            Đặt lịch tiêm
          </Link>
        )}
      </div>

      {!vaccine.active && (
        <div role="status" className="mt-6 flex gap-3 rounded-xl border border-warning-line bg-warning-soft p-4 text-warning">
          <TriangleAlert size={20} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p className="text-base">
            Vắc xin này hiện không còn được cung cấp nên không đặt lịch được.{' '}
            <Link to="/vaccines" className="font-semibold underline">Xem các vắc xin đang có</Link>
          </p>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="min-w-0 space-y-8">
          {/* Key facts at a glance */}
          <section aria-labelledby="vx-facts" className={card}>
            <h2 id="vx-facts" className="sr-only">Thông tin tóm tắt</h2>
            <dl className="grid gap-x-6 sm:grid-cols-2">
              <Fact term="Phòng bệnh" value={diseaseNames || 'Chưa cập nhật'} />
              <Fact term="Nguồn gốc" value={origin || 'Chưa cập nhật'} />
              <Fact term="Đối tượng" value={ageText ?? GROUP_HINT[vaccine.category]} />
              <Fact term="Đường tiêm" value={vaccine.route || 'Chưa cập nhật'} />
              <Fact term="Số mũi cơ bản" value={doses > 0 ? `${doses} mũi` : 'Chưa cập nhật'} />
              <Fact term="Giá tham khảo" value={overallPrice ?? (Array.isArray(availability) ? 'Tạm hết hàng' : 'Liên hệ cơ sở')} />
            </dl>
          </section>

          <nav aria-label="Nội dung trang" className="rounded-xl border border-gray-200 bg-white p-4 lg:p-5">
            <p className="text-base font-semibold text-gray-900">Nội dung</p>
            <ol className="mt-2 grid gap-x-6 sm:grid-cols-2">
              {toc.map((t, i) => (
                <li key={t.id}>
                  <a href={`#${t.id}`} className="inline-flex min-h-11 items-center gap-2 text-base text-primary-600 hover:underline">
                    <span className="tabular-nums text-gray-500">{i + 1}.</span> {t.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {/* 1. Vaccine information */}
          <section id="thong-tin" aria-labelledby="vx-info" className={`${card} scroll-mt-24`}>
            <h2 id="vx-info" className={sectionTitle}>Thông tin vắc xin</h2>
            {vaccine.description && <p className="mt-3 max-w-[70ch] text-base text-gray-700">{vaccine.description}</p>}
            {infoBlocks.length > 0 && (
              <div className="mt-6 space-y-6">
                {infoBlocks.map((b) => (
                  <div key={b.title}>
                    <h3 className={subTitle}>{b.title}</h3>
                    <RichText text={b.text} className="mt-2 max-w-[70ch]" />
                  </div>
                ))}
              </div>
            )}
            {!hasMedicalContent && (
              <p className="mt-3 flex gap-2 text-base text-gray-500">
                <Info size={20} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
                Thông tin chi tiết về vắc xin này đang được cập nhật. Nhân viên y tế sẽ tư vấn khi khám sàng lọc trước khi tiêm.
              </p>
            )}
          </section>

          {/* 2. Who it is for */}
          <section id="doi-tuong" aria-labelledby="vx-target" className={`${card} scroll-mt-24`}>
            <h2 id="vx-target" className={sectionTitle}>Đối tượng</h2>
            <p className="mt-3 text-base text-gray-700">{ageText ?? GROUP_HINT[vaccine.category]}.</p>
          </section>

          {/* 3. Schedule */}
          <section id="phac-do" aria-labelledby="vx-schedule" className={`${card} scroll-mt-24`}>
            <h2 id="vx-schedule" className={sectionTitle}>Phác đồ, lịch tiêm</h2>
            {vaccine.scheduleNotes && (
              <div className="mt-4">
                <h3 className={subTitle}>Theo nhóm tuổi</h3>
                <RichText text={vaccine.scheduleNotes} className="mt-2 max-w-[70ch]" />
              </div>
            )}
            {timeline.length > 0 && (
              <div className="mt-6">
                <h3 className={subTitle}>Khoảng cách khi đặt lịch trên hệ thống</h3>
                <ol className="mt-3 divide-y divide-gray-200">
                  {timeline.map((step) => (
                    <li key={step.doseNumber} className="flex gap-4 py-3 first:pt-0 last:pb-0">
                      <span className="w-16 shrink-0 text-lg font-semibold text-gray-900">Mũi {step.doseNumber}</span>
                      <span className="min-w-0">
                        <span className="block text-base text-gray-900">
                          {step.gap === null ? 'Mũi đầu tiên' : `Ít nhất ${formatInterval(step.gap)} sau mũi ${step.doseNumber - 1}`}
                        </span>
                        {step.gap !== null && step.doseNumber > 2 && (
                          <span className="block text-sm text-gray-500">Sớm nhất khoảng {formatInterval(step.fromFirst)} sau mũi 1</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="mt-4 text-sm text-gray-500">
                  Khi bạn đặt mũi tiếp theo, hệ thống tự tính ngày sớm nhất dựa trên mũi đã tiêm trong sổ.
                  {vaccine.scheduleNotes ? ' Phác đồ theo nhóm tuổi ở trên do bác sĩ xác nhận khi khám sàng lọc.' : ''}
                </p>
              </div>
            )}
          </section>

          {/* 4. Where and how much */}
          <section id="noi-tiem" aria-labelledby="vx-where" className={`${card} scroll-mt-24`}>
            <h2 id="vx-where" className={sectionTitle}>Nơi tiêm và giá</h2>
            {availability === 'unavailable' ? (
              <FacilitiesFallback />
            ) : availability === null ? (
              <div className="mt-4"><LoadingState label="Đang tải nơi tiêm…" rows={2} /></div>
            ) : availability.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="Hiện chưa cơ sở nào còn vắc xin này."
                  hint="Hàng về sẽ hiện ở đây. Bạn có thể xem vắc xin khác phòng cùng bệnh ở cuối trang."
                />
              </div>
            ) : (
              <>
                <p className="mt-1 text-base text-gray-500">
                  Có tại {availability.length} cơ sở. Giá có thể khác nhau giữa các cơ sở và đã gồm khám sàng lọc.
                </p>
                <ul className="mt-4 divide-y divide-gray-200">
                  {availability.map((a) => {
                    const price = formatPriceRange(a.minPrice, a.maxPrice)
                    return (
                      <li key={a.facilityId} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <FacilityInfo
                            facility={{ name: a.facilityName, address: a.address, provinceName: a.provinceName, phone: a.phone, openingHours: a.openingHours }}
                            headingLevel={3}
                          />
                        </div>
                        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                          {price && <p className="text-lg font-semibold tabular-nums text-gray-900">{price}</p>}
                          {vaccine.active && (
                            <Link
                              to={`${bookHref}&facilityId=${a.facilityId}`}
                              className={secondaryBtn}
                            >
                              Đặt lịch tại đây{' '}
                              <span className="sr-only">để tiêm {vaccine.name} tại {a.facilityName}</span>
                            </Link>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
          </section>

          <section id="luu-y" aria-labelledby="vx-care" className={`${card} scroll-mt-24`}>
            <h2 id="vx-care" className={sectionTitle}>Trước và sau khi tiêm</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-base text-gray-700 marker:text-gray-500">
              {BEFORE_AFTER.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </section>

          <p className="flex gap-2 text-sm text-gray-500">
            <Info size={18} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
            Thông tin trên trang chỉ để tham khảo, không thay thế chỉ định của bác sĩ. Nhân viên y tế sẽ khám sàng lọc và tư vấn trước mỗi mũi tiêm.
          </p>
        </div>

        {/* Booking panel: below the content on mobile, sticky on the right on desktop */}
        {vaccine.active && (
          <aside aria-labelledby="vx-book" className={`${card} lg:sticky lg:top-24`}>
            <h2 id="vx-book" className="text-lg font-semibold text-gray-900">Đặt lịch tiêm</h2>
            {overallPrice && (
              <p className="mt-2 text-base">
                <span className="text-gray-500">Giá tham khảo: </span>
                <span className="font-semibold tabular-nums text-gray-900">{overallPrice}</span>
              </p>
            )}
            <p className="mt-1 text-base text-gray-500">
              Chọn cơ sở và ngày tiêm. {doses > 1 ? `Phác đồ gồm ${doses} mũi; mỗi lần đặt một mũi.` : ''}
            </p>
            <Link to={bookHref} className={`${primaryBtn} mt-4 w-full`}>
              <CalendarPlus size={20} strokeWidth={1.75} aria-hidden="true" />
              Đặt lịch tiêm {vaccine.name}
            </Link>
            {!isCitizen && (
              <p className="mt-3 text-sm text-gray-500">
                Cần đăng nhập để đặt lịch. Chưa có tài khoản?{' '}
                <Link to={`/register?next=${encodeURIComponent(bookHref)}`} className="font-semibold text-primary-600 hover:underline">
                  Tạo tài khoản
                </Link>
              </p>
            )}
          </aside>
        )}
      </div>

      <RelatedVaccines vaccine={vaccine} />
    </>
  )
}

function Fact({ term, value }: { term: string; value: string }) {
  return (
    // Rule above each fact except the first row (1 column on mobile, 2 from sm).
    <div className="border-t border-gray-200 py-3 first:border-t-0 sm:[&:nth-child(2)]:border-t-0">
      <dt className="text-sm text-gray-500">{term}</dt>
      <dd className="mt-0.5 text-base font-medium text-gray-900">{value}</dd>
    </div>
  )
}

/** Older BE without the availability API: list every facility and say stock is unknown. */
function FacilitiesFallback() {
  const [reloadKey, setReloadKey] = useState(0)
  const { data: facilities, error } = useFacilities(reloadKey)

  return (
    <>
      <p className="mt-1 text-base text-gray-500">
        Trang chưa hiển thị được cơ sở nào đang có sẵn vắc xin này và giá tại từng cơ sở. Nên gọi cho cơ sở trước khi đến.
      </p>
      <div className="mt-4">
        {error ? (
          <ErrorBanner message="Không tải được danh sách cơ sở." onRetry={() => setReloadKey((k) => k + 1)} />
        ) : !facilities ? (
          <LoadingState label="Đang tải danh sách cơ sở…" rows={2} />
        ) : facilities.length === 0 ? (
          <EmptyState title="Chưa có cơ sở tiêm chủng nào." />
        ) : (
          <ul className="divide-y divide-gray-200">
            {facilities.map((f) => (
              <li key={f.id} className="py-3 first:pt-0 last:pb-0">
                <FacilityInfo facility={f} headingLevel={3} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

/** Other active vaccines that protect against at least one of the same diseases. */
function RelatedVaccines({ vaccine }: { vaccine: VaccineResponse }) {
  const catalog = useVaccineCatalog(0)
  const related = useMemo(() => {
    if (!catalog.data) return []
    const ids = new Set(vaccine.diseases.map((d) => d.id))
    return catalog.data.vaccines.filter((v) => v.id !== vaccine.id && v.diseases.some((d) => ids.has(d.id)))
  }, [catalog.data, vaccine])

  // Quiet extra: show nothing while loading, on error, or when there is no alternative.
  if (related.length === 0) return null

  return (
    <section aria-labelledby="vx-related" className="mt-12">
      <h2 id="vx-related" className={`${sectionTitle} flex items-center gap-2`}>
        <Syringe size={22} strokeWidth={1.75} className="text-primary-600" aria-hidden="true" />
        Vắc xin khác phòng cùng bệnh
      </h2>
      <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {related.map((v) => <VaccineCard key={v.id} vaccine={v} />)}
      </ul>
    </section>
  )
}
