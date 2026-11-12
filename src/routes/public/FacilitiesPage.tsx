import { useMetaDescription } from '@/lib/hooks/useMetaDescription'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import type { FacilityResponse } from '@/lib/api/facilities'
import { useFacilities } from '@/lib/hooks/useFacilities'
import FacilityInfo from '@/components/domain/FacilityInfo'
import { matchesQuery } from '@/lib/utils/text'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'
import EmptyState from '@/components/ui/EmptyState'

const linkBtn = 'inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary-600 hover:underline'

/**
 * Public list of vaccination facilities, grouped by province. Filters live in the URL
 * (`?q=`, `?province=`) like the vaccine catalogue.
 */
export default function FacilitiesPage() {
  useMetaDescription('Danh sách cơ sở tiêm chủng theo tỉnh, thành phố: địa chỉ, giờ mở cửa, số điện thoại và chỉ đường.')
  const [params, setParams] = useSearchParams()
  const [reloadKey, setReloadKey] = useState(0)
  const facilities = useFacilities(reloadKey)

  const q = params.get('q') ?? ''
  const [draft, setDraft] = useState(q)
  useEffect(() => { setDraft(q) }, [q])

  useEffect(() => {
    document.title = 'Cơ sở tiêm chủng – Sổ Tiêm Chủng'
  }, [])

  // Provinces that actually have a facility, so the filter never leads to an empty list.
  const provinces = useMemo(() => {
    const byCode = new Map<string, string>()
    for (const f of facilities.data ?? []) byCode.set(f.provinceCode, f.provinceName)
    return [...byCode].map(([code, name]) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  }, [facilities.data])

  const rawProvince = params.get('province')
  const province = provinces.some((p) => p.code === rawProvince) ? rawProvince : null

  function update(next: { q?: string; province?: string | null }) {
    const p = new URLSearchParams(params)
    const set = (key: string, value: string | null) => (value ? p.set(key, value) : p.delete(key))
    if (next.q !== undefined) set('q', next.q.trim() || null)
    if (next.province !== undefined) set('province', next.province)
    setParams(p, { replace: true })
  }

  const filtered = useMemo(
    () =>
      (facilities.data ?? []).filter(
        (f) =>
          (!province || f.provinceCode === province) &&
          matchesQuery(q, [f.name, f.address, f.wardName ?? '', f.provinceName ?? '']),
      ),
    [facilities.data, province, q],
  )

  // Group by province (the list is already sorted province → name).
  const groups = useMemo(() => {
    const out: { code: string; name: string; items: FacilityResponse[] }[] = []
    for (const f of filtered) {
      const last = out[out.length - 1]
      if (last && last.code === f.provinceCode) last.items.push(f)
      else out.push({ code: f.provinceCode, name: f.provinceName, items: [f] })
    }
    return out
  }, [filtered])

  const hasFilter = !!q || !!province

  return (
    <div className="mx-auto w-full max-w-[70rem] px-4 py-8 md:px-8 lg:py-10">
      <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">Cơ sở tiêm chủng</h1>
      <p className="mt-2 max-w-[70ch] text-base text-gray-500">
        Tìm cơ sở gần bạn theo tỉnh, thành phố hoặc địa chỉ. Bạn chọn cơ sở khi đặt lịch tiêm.
      </p>

      <div className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:gap-6">
        <form
          role="search"
          className="w-full max-w-xl"
          onSubmit={(e) => {
            e.preventDefault()
            update({ q: draft })
          }}
        >
          <label htmlFor="facility-search" className="mb-2 block text-sm font-semibold text-gray-700">
            Tìm theo tên cơ sở, phường hoặc địa chỉ
          </label>
          <div className="flex gap-2">
            <input
              id="facility-search"
              type="search"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value)
                if (e.target.value === '' && q) update({ q: '' })
              }}
              placeholder="Ví dụ: Ba Đình, Giải Phóng"
              className="min-h-12 min-w-0 flex-1 rounded-lg border border-gray-400 bg-white px-3.5 text-base placeholder:text-gray-500"
            />
            <button
              type="submit"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700"
            >
              <Search size={20} strokeWidth={1.75} aria-hidden="true" />
              Tìm
            </button>
          </div>
        </form>

        {provinces.length > 1 && (
          <div className="w-full lg:w-72">
            <label htmlFor="province-filter" className="mb-2 block text-sm font-semibold text-gray-700">Tỉnh, thành phố</label>
            <select
              id="province-filter"
              value={province ?? ''}
              onChange={(e) => update({ province: e.target.value || null })}
              className="min-h-12 w-full rounded-lg border border-gray-400 bg-white px-3 text-base text-gray-900"
            >
              <option value="">Tất cả tỉnh, thành phố</option>
              {provinces.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
            </select>
          </div>
        )}
      </div>

      <section aria-labelledby="facility-results" className="mt-6 border-t border-gray-200 pt-5">
        <h2 id="facility-results" className="sr-only">Kết quả</h2>

        {facilities.error && (
          <ErrorBanner
            message="Không tải được danh sách cơ sở. Kiểm tra kết nối mạng rồi thử lại."
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        )}

        {!facilities.error && !facilities.data && <LoadingState label="Đang tải danh sách cơ sở…" rows={3} />}

        {facilities.data && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-base text-gray-500" aria-live="polite">
                {hasFilter ? 'Tìm thấy ' : 'Có '}
                <span className="font-semibold text-gray-900">{filtered.length}</span> cơ sở
                {!hasFilter && provinces.length > 0 && <> tại {provinces.length} tỉnh, thành phố</>}
              </p>
              {hasFilter && (
                <button type="button" onClick={() => update({ q: '', province: null })} className={linkBtn}>
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                  Xóa bộ lọc
                </button>
              )}
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                title={hasFilter ? 'Không có cơ sở nào khớp với lựa chọn của bạn.' : 'Chưa có cơ sở tiêm chủng nào.'}
                hint={hasFilter ? 'Thử từ khóa khác hoặc chọn tỉnh, thành phố khác.' : 'Vui lòng quay lại sau.'}
              />
            ) : (
              <div className="space-y-8">
                {groups.map((g) => (
                  <section key={g.code} aria-labelledby={`prov-${g.code}`}>
                    <h3 id={`prov-${g.code}`} className="text-xl font-semibold text-gray-900">
                      {g.name} <span className="text-base font-normal text-gray-500">· {g.items.length} cơ sở</span>
                    </h3>
                    <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                      {g.items.map((f) => (
                        <li key={f.id} className="flex flex-col rounded-xl border border-gray-200 bg-white p-4 lg:p-5">
                          <FacilityInfo facility={f} headingLevel={4} nameTo={`/facilities/${f.id}`} />
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}

            <p className="mt-8 max-w-[70ch] text-sm text-gray-500">
              Xem cơ sở nào đang có vắc xin và giá tại từng nơi ở trang chi tiết của mỗi vắc xin. Nên gọi cho cơ sở trước khi đến.
            </p>
          </>
        )}
      </section>
    </div>
  )
}
