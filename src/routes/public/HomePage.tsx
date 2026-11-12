import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BookOpenCheck,
  Building2,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Syringe,
  type LucideIcon,
} from 'lucide-react'
import { getAllVaccines, getVaccine } from '@/lib/api/vaccines'
import { getAllFacilities, type FacilityResponse } from '@/lib/api/facilities'
import type { Disease, VaccineResponse, VaccineSummary } from '@/lib/types/vaccine'
import type { VaccineCategory } from '@/lib/types/enums'
import { CATEGORY, TARGET_GROUPS, fitsGroup } from '@/components/domain/vaccineCategory'
import { Badge } from '@/components/domain/StatusBadge'
import { describeSchedule } from '@/lib/utils/doseSchedule'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'
import EmptyState from '@/components/ui/EmptyState'

const container = 'mx-auto w-full max-w-[70rem] px-4 md:px-8'
const primaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700'
const secondaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-gray-400 bg-white px-5 text-base font-semibold text-gray-700 hover:bg-gray-100'
const textLink = 'inline-flex min-h-11 items-center font-semibold text-primary-600 hover:underline'
const sectionTitle = 'text-xl font-semibold text-gray-900 lg:text-2xl'

const FEATURED_LIMIT = 6
const FACILITY_LIMIT = 3

const SHORTCUTS: { to: string; label: string; hint: string; Icon: LucideIcon }[] = [
  { to: '/vaccines',           label: 'Danh mục vắc xin', hint: 'Phòng bệnh gì, tiêm mấy mũi',   Icon: Syringe },
  { to: '/facilities',         label: 'Cơ sở tiêm chủng', hint: 'Địa chỉ, số điện thoại',         Icon: Building2 },
  { to: '/citizen/vaccines',   label: 'Đặt lịch tiêm',    hint: 'Chọn cơ sở và ngày tiêm',        Icon: CalendarPlus },
  { to: '/citizen/history',    label: 'Sổ tiêm của tôi',  hint: 'Các mũi đã tiêm, số lô',         Icon: ClipboardList },
  { to: '/citizen/advisor',    label: 'Tư vấn AI',        hint: 'Hỏi về lịch tiêm của bạn',       Icon: MessageCircle },
]

const STEPS = [
  { title: 'Tạo tài khoản', body: 'Đăng ký bằng số điện thoại, kèm ngày sinh và số căn cước để cơ sở xác nhận đúng người.' },
  { title: 'Chọn vắc xin và cơ sở', body: 'Xem vắc xin phòng bệnh gì, phác đồ mấy mũi, rồi chọn cơ sở thuận tiện cho bạn.' },
  { title: 'Chọn ngày tiêm', body: 'Hệ thống chỉ cho chọn ngày còn chỗ và đủ khoảng cách so với mũi trước.' },
  { title: 'Đến tiêm và xem sổ', body: 'Mang căn cước khi đến. Sau khi tiêm, mũi tiêm có ngày, số lô và cơ sở hiện ngay trong sổ.' },
]

const FAQ = [
  {
    q: 'Tôi có cần tài khoản để xem thông tin vắc xin không?',
    a: 'Không. Danh mục vắc xin và danh sách cơ sở xem được mà không cần đăng nhập. Bạn chỉ cần tài khoản khi đặt lịch và xem sổ tiêm.',
  },
  {
    q: 'Khi đi tiêm tôi cần mang gì?',
    a: 'Mang căn cước công dân. Nhân viên y tế sẽ đối chiếu họ tên, ngày sinh và số căn cước với lịch hẹn trước khi tiêm.',
  },
  {
    q: 'Khi nào tôi tiêm được mũi tiếp theo?',
    a: 'Mỗi vắc xin có khoảng cách tối thiểu giữa các mũi. Sau khi bạn tiêm, trang đặt lịch sẽ hiện ngày sớm nhất có thể tiêm mũi kế tiếp.',
  },
  {
    q: 'Tôi có hủy lịch hẹn được không?',
    a: 'Có. Vào mục Lịch hẹn, chọn lịch muốn hủy. Lịch hẹn đã hủy vẫn được lưu lại để bạn theo dõi.',
  },
  {
    q: 'Nếu thông tin mũi tiêm bị ghi sai thì sao?',
    a: 'Cơ sở tiêm sẽ đính chính bản ghi. Bản ghi cũ không bị xóa mà được đánh dấu vô hiệu kèm lý do, để lịch sử luôn truy được.',
  },
]

type Catalog = {
  vaccines: VaccineSummary[]
  /** Details (diseases, dose schedule) by vaccine id — missing if that one request failed. */
  details: Map<number, VaccineResponse>
}

function useCatalog(reloadKey: number) {
  const [data, setData] = useState<Catalog | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    setData(null)
    setError(false)
    getAllVaccines()
      .then(async (all) => {
        const vaccines = all.filter((v) => v.active).sort((a, b) => a.name.localeCompare(b.name, 'vi'))
        // GET /vaccines has no diseases or schedule (BE gap C20), so fetch each detail. The list is small;
        // a failed detail only hides that vaccine's diseases, it does not fail the page.
        const settled = await Promise.allSettled(vaccines.map((v) => getVaccine(v.id)))
        const details = new Map<number, VaccineResponse>()
        settled.forEach((r) => { if (r.status === 'fulfilled') details.set(r.value.id, r.value) })
        if (!cancelled) setData({ vaccines, details })
      })
      .catch(() => { if (!cancelled) setError(true) })
    return () => { cancelled = true }
  }, [reloadKey])

  return { data, error }
}

function useFacilities(reloadKey: number) {
  const [data, setData] = useState<FacilityResponse[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    setData(null)
    setError(false)
    getAllFacilities()
      .then((all) => { if (!cancelled) setData(all.filter((f) => f.active)) })
      .catch(() => { if (!cancelled) setError(true) })
    return () => { cancelled = true }
  }, [reloadKey])

  return { data, error }
}

export default function HomePage() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [catalogKey, setCatalogKey] = useState(0)
  const [facilityKey, setFacilityKey] = useState(0)
  const catalog = useCatalog(catalogKey)
  const facilities = useFacilities(facilityKey)

  useEffect(() => {
    document.title = 'Sổ Tiêm Chủng – Tra cứu vắc xin và đặt lịch tiêm'
  }, [])

  const diseases = useMemo(() => {
    if (!catalog.data) return []
    const byId = new Map<number, Disease>()
    catalog.data.details.forEach((d) => d.diseases.forEach((x) => byId.set(x.id, x)))
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  }, [catalog.data])

  const groupCounts = useMemo(() => {
    const counts = new Map<VaccineCategory, number>()
    for (const g of TARGET_GROUPS) {
      counts.set(g, catalog.data?.vaccines.filter((v) => fitsGroup(v.category, g)).length ?? 0)
    }
    return counts
  }, [catalog.data])

  const provinceCount = useMemo(
    () => new Set((facilities.data ?? []).map((f) => f.provinceCode)).size,
    [facilities.data],
  )

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    const q = query.trim()
    navigate(q ? `/vaccines?q=${encodeURIComponent(q)}` : '/vaccines')
  }

  return (
    <>
      {/* Hero */}
      <section aria-labelledby="home-title" className="border-b border-gray-200 bg-white">
        <div className={`${container} grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-center lg:py-16`}>
          <div>
            <h1 id="home-title" className="max-w-xl text-3xl font-bold leading-tight text-balance text-gray-900">
              Tra cứu vắc xin, chọn cơ sở và đặt lịch tiêm
            </h1>
            <p className="mt-3 max-w-xl text-lg text-gray-500">
              Xem vắc xin phòng bệnh gì, tiêm mấy mũi, cơ sở nào gần bạn. Mỗi mũi đã tiêm được lưu vào sổ tiêm điện tử.
            </p>

            <form role="search" onSubmit={handleSearch} className="mt-6 max-w-xl">
              <label htmlFor="home-search" className="mb-2 block text-sm font-semibold text-gray-700">
                Tìm theo tên vắc xin hoặc tên bệnh
              </label>
              <div className="flex gap-2">
                <input
                  id="home-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ví dụ: cúm, viêm gan B"
                  className="min-h-12 min-w-0 flex-1 rounded-lg border border-gray-400 bg-white px-3.5 text-base placeholder:text-gray-500"
                />
                <button type="submit" className={primaryBtn}>
                  <Search size={20} strokeWidth={1.75} aria-hidden="true" />
                  Tìm
                </button>
              </div>
            </form>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link to="/citizen/vaccines" className={primaryBtn}>
                <CalendarPlus size={20} strokeWidth={1.75} aria-hidden="true" />
                Đặt lịch tiêm
              </Link>
              <Link to="/vaccines" className={secondaryBtn}>Xem danh mục vắc xin</Link>
            </div>
          </div>

          {/* The one memorable element (DESIGN.md §1): a line from the vaccination book. Illustrative only. */}
          <figure className="rounded-xl border border-gray-200 bg-gray-50 p-4 lg:p-6">
            <figcaption className="text-sm font-medium text-gray-500">Minh họa một dòng trong sổ tiêm</figcaption>
            <div className="mt-3 flex gap-4 rounded-xl border border-gray-200 bg-white p-4" aria-hidden="true">
              <div className="w-20 shrink-0 text-center">
                <p className="text-2xl font-bold tabular-nums text-gray-900">09/11</p>
                <p className="text-sm tabular-nums text-gray-500">2026</p>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-semibold text-gray-900">Engerix-B</p>
                <p className="text-sm text-gray-500">Mũi 2 · Lô EB-2611 · Cơ sở gần nhà</p>
                <Badge label="Đã tiêm" tone="success" Icon={CheckCircle2} className="mt-2" />
              </div>
            </div>
            <p className="mt-3 text-sm text-gray-500">
              Mỗi mũi ghi rõ ngày, mũi số mấy, số lô và nơi tiêm, giống cuốn sổ tiêm giấy.
            </p>
          </figure>
        </div>
      </section>

      <div className={`${container} space-y-12 py-10 lg:space-y-16 lg:py-14`}>
        {/* Shortcuts */}
        <section aria-labelledby="home-shortcuts">
          <h2 id="home-shortcuts" className="sr-only">Lối tắt</h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {SHORTCUTS.map(({ to, label, hint, Icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="flex h-full min-h-16 items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 hover:border-primary-600 hover:bg-primary-50 lg:flex-col lg:items-start"
                >
                  <Icon size={24} strokeWidth={1.75} className="shrink-0 text-primary-600" aria-hidden="true" />
                  <span>
                    <span className="block text-base font-semibold text-gray-900">{label}</span>
                    <span className="block text-sm text-gray-500">{hint}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {catalog.error && (
          <ErrorBanner
            message="Không tải được danh mục vắc xin. Kiểm tra kết nối mạng rồi thử lại."
            onRetry={() => setCatalogKey((k) => k + 1)}
          />
        )}

        {/* "Tôi nên tiêm gì?" — by target group */}
        {!catalog.error && (
          <section aria-labelledby="home-groups">
            <h2 id="home-groups" className={sectionTitle}>Tôi nên tiêm gì?</h2>
            <p className="mt-1 text-base text-gray-500">Chọn nhóm đối tượng để xem các vắc xin phù hợp.</p>
            {!catalog.data ? (
              <div className="mt-4"><LoadingState label="Đang tải nhóm đối tượng…" rows={1} /></div>
            ) : (
              <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {TARGET_GROUPS.map((group) => {
                  const { label, Icon } = CATEGORY[group]
                  const count = groupCounts.get(group) ?? 0
                  return (
                    <li key={group}>
                      {count > 0 ? (
                        <Link
                          to={`/vaccines?category=${group}`}
                          className="flex min-h-16 items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 hover:border-primary-600 hover:bg-primary-50"
                        >
                          <Icon size={24} strokeWidth={1.75} className="shrink-0 text-primary-600" aria-hidden="true" />
                          <span>
                            <span className="block text-base font-semibold text-gray-900">{label}</span>
                            <span className="block text-sm text-gray-500">{count} loại vắc xin</span>
                          </span>
                        </Link>
                      ) : (
                        // Never link to an empty list; say so instead.
                        <div className="flex min-h-16 items-center gap-3 rounded-xl border border-dashed border-gray-300 p-4">
                          <Icon size={24} strokeWidth={1.75} className="shrink-0 text-gray-500" aria-hidden="true" />
                          <span>
                            <span className="block text-base font-semibold text-gray-700">{label}</span>
                            <span className="block text-sm text-gray-500">Chưa có vắc xin</span>
                          </span>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )}

        {/* By disease */}
        {!catalog.error && catalog.data && diseases.length > 0 && (
          <section aria-labelledby="home-diseases">
            <h2 id="home-diseases" className={sectionTitle}>Tìm theo bệnh cần phòng</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {diseases.map((d) => (
                <li key={d.id}>
                  <Link
                    to={`/vaccines?disease=${d.id}`}
                    className="inline-flex min-h-11 items-center rounded-full border border-gray-400 bg-white px-4 text-base font-medium text-gray-700 hover:border-primary-600 hover:bg-primary-50 hover:text-primary-700"
                  >
                    {d.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Vaccines */}
        {!catalog.error && (
          <section aria-labelledby="home-vaccines">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 id="home-vaccines" className={sectionTitle}>Vắc xin hiện có</h2>
                <p className="mt-1 text-base text-gray-500">Bấm vào từng vắc xin để xem phác đồ và đặt lịch.</p>
              </div>
              {catalog.data && catalog.data.vaccines.length > FEATURED_LIMIT && (
                <Link to="/vaccines" className={textLink}>Xem tất cả {catalog.data.vaccines.length} vắc xin</Link>
              )}
            </div>

            {!catalog.data ? (
              <div className="mt-4"><LoadingState label="Đang tải danh sách vắc xin…" rows={3} /></div>
            ) : catalog.data.vaccines.length === 0 ? (
              <div className="mt-4"><EmptyState title="Hiện chưa có vắc xin nào." hint="Vui lòng quay lại sau." /></div>
            ) : (
              <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {catalog.data.vaccines.slice(0, FEATURED_LIMIT).map((v) => (
                  <VaccineCard key={v.id} vaccine={v} detail={catalog.data!.details.get(v.id)} />
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Facilities */}
        <section aria-labelledby="home-facilities">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="home-facilities" className={sectionTitle}>Cơ sở tiêm chủng</h2>
              {facilities.data && facilities.data.length > 0 && (
                <p className="mt-1 text-base text-gray-500">
                  {facilities.data.length} cơ sở tại {provinceCount} tỉnh, thành phố.
                </p>
              )}
            </div>
            {facilities.data && facilities.data.length > 0 && (
              <Link to="/facilities" className={textLink}>Xem tất cả cơ sở</Link>
            )}
          </div>

          <div className="mt-4">
            {facilities.error ? (
              <ErrorBanner
                message="Không tải được danh sách cơ sở. Kiểm tra kết nối mạng rồi thử lại."
                onRetry={() => setFacilityKey((k) => k + 1)}
              />
            ) : !facilities.data ? (
              <LoadingState label="Đang tải danh sách cơ sở…" rows={2} />
            ) : facilities.data.length === 0 ? (
              <EmptyState title="Chưa có cơ sở tiêm chủng nào." hint="Vui lòng quay lại sau." />
            ) : (
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {facilities.data.slice(0, FACILITY_LIMIT).map((f) => (
                  <li key={f.id} className="flex flex-col rounded-xl border border-gray-200 bg-white p-4 lg:p-5">
                    <p className="text-lg font-semibold text-gray-900">{f.name}</p>
                    <p className="mt-2 flex gap-2 text-base text-gray-700">
                      <MapPin size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-gray-500" aria-hidden="true" />
                      <span>{[f.address, f.provinceName].filter(Boolean).join(', ')}</span>
                    </p>
                    {f.phone && (
                      <a href={`tel:${f.phone}`} className="mt-1 inline-flex min-h-11 items-center gap-2 text-base font-semibold text-primary-600 hover:underline">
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

        {/* How it works */}
        <section aria-labelledby="home-steps">
          <h2 id="home-steps" className={sectionTitle}>Đặt lịch tiêm trong 4 bước</h2>
          <ol className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-xl border border-gray-200 bg-white p-4 lg:p-5">
                <p className="flex items-start gap-3">
                  <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-base font-bold tabular-nums text-primary-700">
                    {i + 1}
                  </span>
                  <span className="text-lg font-semibold text-gray-900">{s.title}</span>
                </p>
                <p className="mt-2 text-base text-gray-500">{s.body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Link to="/register" className={primaryBtn}>
              <BookOpenCheck size={20} strokeWidth={1.75} aria-hidden="true" />
              Tạo tài khoản
            </Link>
            <Link to="/login" className={secondaryBtn}>Tôi đã có tài khoản</Link>
          </div>
        </section>

        {/* FAQ — native disclosure: keyboard and screen readers work without extra code */}
        <section aria-labelledby="home-faq">
          <h2 id="home-faq" className={sectionTitle}>Câu hỏi thường gặp</h2>
          <div className="mt-4 divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
            {FAQ.map((item) => (
              <details key={item.q} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-base font-semibold text-gray-900 lg:px-5 [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown size={20} strokeWidth={1.75} className="shrink-0 text-gray-500 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
                </summary>
                <p className="max-w-[70ch] px-4 pb-4 text-base text-gray-700 lg:px-5">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}

function VaccineCard({ vaccine, detail }: { vaccine: VaccineSummary; detail?: VaccineResponse }) {
  const { label, Icon } = CATEGORY[vaccine.category]
  const schedule = detail ? describeSchedule(detail.doseSchedules) : []
  const diseaseNames = detail?.diseases.map((d) => d.name).join(', ')

  return (
    <li className="flex flex-col rounded-xl border border-gray-200 bg-white p-4 lg:p-5">
      <p className="text-lg font-semibold text-gray-900">{vaccine.name}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Badge label={label} tone="info" Icon={Icon} />
        {vaccine.totalDoses > 0 && <span className="text-base text-gray-500">{vaccine.totalDoses} mũi</span>}
      </div>
      {diseaseNames && <p className="mt-3 text-base text-gray-700">Phòng bệnh: {diseaseNames}</p>}
      {schedule.length > 0 && (
        <ul className="mt-1 text-sm text-gray-500">
          {schedule.map((line) => <li key={line}>{line}</li>)}
        </ul>
      )}
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <Link to={`/vaccines/${vaccine.id}`} aria-label={`Xem chi tiết ${vaccine.name}`} className={`${secondaryBtn} flex-1`}>
          Xem chi tiết
        </Link>
        <Link to={`/citizen/book?vaccineId=${vaccine.id}`} aria-label={`Đặt lịch tiêm ${vaccine.name}`} className={`${primaryBtn} flex-1`}>
          Đặt lịch
        </Link>
      </div>
    </li>
  )
}
