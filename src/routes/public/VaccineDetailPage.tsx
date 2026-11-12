import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { CalendarPlus, ChevronRight, Info, MapPin, Phone, Syringe, TriangleAlert } from 'lucide-react'
import { getVaccine } from '@/lib/api/vaccines'
import { getAllFacilities, type FacilityResponse } from '@/lib/api/facilities'
import type { VaccineResponse } from '@/lib/types/vaccine'
import { useAuth } from '@/lib/auth/useAuth'
import { useVaccineCatalog } from '@/lib/hooks/useVaccineCatalog'
import { CATEGORY } from '@/components/domain/vaccineCategory'
import { Badge } from '@/components/domain/StatusBadge'
import VaccineCard from '@/components/domain/VaccineCard'
import { formatInterval, scheduleTimeline } from '@/lib/utils/doseSchedule'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'
import EmptyState from '@/components/ui/EmptyState'

const container = 'mx-auto w-full max-w-[70rem] px-4 py-8 md:px-8 lg:py-10'
const primaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700'
const textLink = 'inline-flex min-h-11 items-center font-semibold text-primary-600 hover:underline'
const card = 'rounded-xl border border-gray-200 bg-white p-4 lg:p-6'
const sectionTitle = 'text-xl font-semibold text-gray-900'

/** Who a target group covers, in plain words. */
const GROUP_HINT: Record<VaccineResponse['category'], string> = {
  CHILD:          'Trẻ em',
  ADULT:          'Người lớn',
  PREGNANT_WOMEN: 'Phụ nữ mang thai hoặc chuẩn bị mang thai',
  ELDERLY:        'Người cao tuổi',
  ALL_AGES:       'Mọi lứa tuổi (nhân viên y tế sẽ xác nhận khi khám sàng lọc)',
}

// General guidance only — nothing vaccine-specific (the BE has no such content yet, C20).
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

export default function VaccineDetailPage() {
  const { id } = useParams()
  // BE answers a non-numeric id with 500 (C11/C12), so treat it as "not found" before calling.
  const vaccineId = /^\d+$/.test(id ?? '') ? Number(id) : null
  const [reloadKey, setReloadKey] = useState(0)
  const [load, setLoad] = useState<Load>({ state: 'loading' })

  useEffect(() => {
    if (vaccineId === null) {
      setLoad({ state: 'notFound' })
      return
    }
    let cancelled = false
    setLoad({ state: 'loading' })
    getVaccine(vaccineId)
      .then((vaccine) => { if (!cancelled) setLoad({ state: 'ok', vaccine }) })
      .catch((err) => {
        if (cancelled) return
        setLoad({ state: isAxiosError(err) && err.response?.status === 404 ? 'notFound' : 'error' })
      })
    return () => { cancelled = true }
  }, [vaccineId, reloadKey])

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

      {load.state === 'ok' && <VaccineDetail vaccine={load.vaccine} />}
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

function VaccineDetail({ vaccine }: { vaccine: VaccineResponse }) {
  const { isAuthenticated, role } = useAuth()
  const isCitizen = isAuthenticated && role === 'CITIZEN'
  const { label, Icon } = CATEGORY[vaccine.category]
  const timeline = scheduleTimeline(vaccine.doseSchedules)
  const doses = vaccine.totalDoses || timeline.length
  const diseaseNames = vaccine.diseases.map((d) => d.name).join(', ')
  const bookHref = `/citizen/book?vaccineId=${vaccine.id}`

  return (
    <>
      <div className="mt-4">
        <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">{vaccine.name}</h1>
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
          {/* General info */}
          <section aria-labelledby="vx-info" className={card}>
            <h2 id="vx-info" className={sectionTitle}>Thông tin chung</h2>
            <dl className="mt-4 divide-y divide-gray-200">
              <InfoRow term="Phòng bệnh" value={diseaseNames || 'Chưa cập nhật'} />
              <InfoRow term="Đối tượng" value={GROUP_HINT[vaccine.category]} />
              <InfoRow term="Số mũi theo phác đồ" value={doses > 0 ? `${doses} mũi` : 'Chưa cập nhật'} />
            </dl>
            <p className="mt-4 flex gap-2 text-sm text-gray-500">
              <Info size={18} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
              Nước sản xuất, đường tiêm, chống chỉ định và phản ứng sau tiêm chưa có trên trang. Nhân viên y tế sẽ tư vấn khi khám sàng lọc trước khi tiêm.
            </p>
          </section>

          {/* Dose schedule — same reading rhythm as a line in the vaccination book */}
          {timeline.length > 0 && (
            <section aria-labelledby="vx-schedule" className={card}>
              <h2 id="vx-schedule" className={sectionTitle}>Phác đồ tiêm</h2>
              <ol className="mt-4 divide-y divide-gray-200">
                {timeline.map((step) => (
                  <li key={step.doseNumber} className="flex gap-4 py-3 first:pt-0 last:pb-0">
                    <span className="w-16 shrink-0 text-lg font-semibold text-gray-900">Mũi {step.doseNumber}</span>
                    <span className="min-w-0">
                      <span className="block text-base text-gray-900">
                        {step.gap === null
                          ? 'Mũi đầu tiên'
                          : `Ít nhất ${formatInterval(step.gap)} sau mũi ${step.doseNumber - 1}`}
                      </span>
                      {step.gap !== null && step.doseNumber > 2 && (
                        <span className="block text-sm text-gray-500">Sớm nhất khoảng {formatInterval(step.fromFirst)} sau mũi 1</span>
                      )}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-sm text-gray-500">
                Đây là khoảng cách tối thiểu. Khi bạn đặt mũi tiếp theo, hệ thống tự tính ngày sớm nhất dựa trên mũi đã tiêm trong sổ.
              </p>
            </section>
          )}

          <section aria-labelledby="vx-care" className={card}>
            <h2 id="vx-care" className={sectionTitle}>Trước và sau khi tiêm</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-base text-gray-700 marker:text-gray-500">
              {BEFORE_AFTER.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </section>

          <FacilitiesSection />
        </div>

        {/* Booking panel: below the content on mobile, sticky on the right on desktop */}
        {vaccine.active && (
          <aside aria-labelledby="vx-book" className={`${card} lg:sticky lg:top-24`}>
            <h2 id="vx-book" className="text-lg font-semibold text-gray-900">Đặt lịch tiêm</h2>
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

function InfoRow({ term, value }: { term: string; value: string }) {
  return (
    <div className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-base text-gray-500">{term}</dt>
      <dd className="text-base text-gray-900">{value}</dd>
    </div>
  )
}

function FacilitiesSection() {
  const [facilities, setFacilities] = useState<FacilityResponse[] | null>(null)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setFacilities(null)
    setError(false)
    getAllFacilities()
      .then((all) => { if (!cancelled) setFacilities(all.filter((f) => f.active)) })
      .catch(() => { if (!cancelled) setError(true) })
    return () => { cancelled = true }
  }, [reloadKey])

  return (
    <section aria-labelledby="vx-facilities" className={card}>
      <h2 id="vx-facilities" className={sectionTitle}>Cơ sở tiêm chủng</h2>
      {/* BE gap C21: no public API says which facility has this vaccine in stock, or its price. */}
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
                <p className="text-lg font-semibold text-gray-900">{f.name}</p>
                <p className="mt-1 flex gap-2 text-base text-gray-700">
                  <MapPin size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-gray-500" aria-hidden="true" />
                  <span>{[f.address, f.provinceName].filter(Boolean).join(', ')}</span>
                </p>
                {f.phone && (
                  <a href={`tel:${f.phone}`} className="inline-flex min-h-11 items-center gap-2 text-base font-semibold text-primary-600 hover:underline">
                    <Phone size={20} strokeWidth={1.75} aria-hidden="true" />
                    <span className="tabular-nums">{f.phone}</span>
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

/** Other active vaccines that protect against at least one of the same diseases. */
function RelatedVaccines({ vaccine }: { vaccine: VaccineResponse }) {
  const catalog = useVaccineCatalog(0)
  const related = useMemo(() => {
    if (!catalog.data) return []
    const ids = new Set(vaccine.diseases.map((d) => d.id))
    return catalog.data.vaccines.filter(
      (v) => v.id !== vaccine.id && (catalog.data!.details.get(v.id)?.diseases ?? []).some((d) => ids.has(d.id)),
    )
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
        {related.map((v) => <VaccineCard key={v.id} vaccine={v} detail={catalog.data!.details.get(v.id)} />)}
      </ul>
    </section>
  )
}
