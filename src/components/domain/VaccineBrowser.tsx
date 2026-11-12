import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, Search, X } from 'lucide-react'
import type { VaccineCategory } from '@/lib/types/enums'
import { useVaccineCatalog } from '@/lib/hooks/useVaccineCatalog'
import { CATEGORY, TARGET_GROUPS, fitsGroup } from '@/components/domain/vaccineCategory'
import VaccineCard from '@/components/domain/VaccineCard'
import { matchesQuery } from '@/lib/utils/text'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'
import EmptyState from '@/components/ui/EmptyState'

const chipBase = 'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-base font-medium transition-colors'
const chipOn = 'border-primary-600 bg-primary-600 text-white focus-visible:outline-primary-700'
const chipOff = 'border-gray-400 bg-white text-gray-700 hover:bg-gray-100'
const linkBtn = 'inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary-600 hover:underline'

type Group = Exclude<VaccineCategory, 'ALL_AGES'>

/**
 * Vaccine catalogue with search, target-group and disease filters. Filters live in the URL
 * (`?q=`, `?category=`, `?disease=`) so the home page can link straight into a filtered view and
 * the back button works. Used by the public `/vaccines` and the signed-in `/citizen/vaccines`.
 */
export default function VaccineBrowser({ title, intro }: { title: string; intro: string }) {
  const [params, setParams] = useSearchParams()
  const [reloadKey, setReloadKey] = useState(0)
  const catalog = useVaccineCatalog(reloadKey)

  const q = params.get('q') ?? ''
  const rawCategory = params.get('category')
  const category = TARGET_GROUPS.includes(rawCategory as Group) ? (rawCategory as Group) : null
  const rawDisease = Number(params.get('disease'))
  const diseaseId = catalog.data?.diseases.some((d) => d.id === rawDisease) ? rawDisease : null

  // The input is local so typing does not rewrite history on every key; it is committed on submit.
  const [draft, setDraft] = useState(q)
  useEffect(() => { setDraft(q) }, [q])

  function update(next: { q?: string; category?: Group | null; disease?: number | null }) {
    const p = new URLSearchParams(params)
    const set = (key: string, value: string | null) => (value ? p.set(key, value) : p.delete(key))
    if (next.q !== undefined) set('q', next.q.trim() || null)
    if (next.category !== undefined) set('category', next.category)
    if (next.disease !== undefined) set('disease', next.disease ? String(next.disease) : null)
    setParams(p, { replace: true })
  }

  const filtered = useMemo(() => {
    if (!catalog.data) return []
    const { vaccines, details } = catalog.data
    return vaccines.filter((v) => {
      const diseases = details.get(v.id)?.diseases ?? []
      if (category && !fitsGroup(v.category, category)) return false
      if (diseaseId && !diseases.some((d) => d.id === diseaseId)) return false
      return matchesQuery(q, [v.name, ...diseases.map((d) => d.name)])
    })
  }, [catalog.data, category, diseaseId, q])

  const hasFilter = !!q || !!category || !!diseaseId
  const groupHasVaccine = (g: Group) => catalog.data?.vaccines.some((v) => fitsGroup(v.category, g)) ?? false

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">{title}</h1>
      <p className="mt-2 max-w-[70ch] text-base text-gray-500">{intro}</p>

      <form
        role="search"
        className="mt-6 max-w-xl"
        onSubmit={(e) => {
          e.preventDefault()
          update({ q: draft })
        }}
      >
        <label htmlFor="vaccine-search" className="mb-2 block text-sm font-semibold text-gray-700">
          Tìm theo tên vắc xin hoặc tên bệnh
        </label>
        <div className="flex gap-2">
          <input
            id="vaccine-search"
            type="search"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value)
              // Clearing the box (incl. the native ✕) clears the filter right away.
              if (e.target.value === '' && q) update({ q: '' })
            }}
            placeholder="Ví dụ: cúm, viêm gan B"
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

      {catalog.data && (
        <div className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:gap-8">
          <div role="group" aria-labelledby="group-filter-label">
            <p id="group-filter-label" className="mb-2 text-sm font-semibold text-gray-700">Nhóm đối tượng</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={!category}
                onClick={() => update({ category: null })}
                className={`${chipBase} ${!category ? chipOn : chipOff}`}
              >
                {!category && <Check size={16} strokeWidth={2.25} aria-hidden="true" />}
                Tất cả
              </button>
              {/* Only offer groups that have a vaccine, so a chip never leads to an empty list. */}
              {TARGET_GROUPS.filter((g) => g === category || groupHasVaccine(g)).map((g) => {
                const on = category === g
                return (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={on}
                    onClick={() => update({ category: on ? null : g })}
                    className={`${chipBase} ${on ? chipOn : chipOff}`}
                  >
                    {on && <Check size={16} strokeWidth={2.25} aria-hidden="true" />}
                    {CATEGORY[g].label}
                  </button>
                )
              })}
            </div>
          </div>

          {catalog.data.diseases.length > 0 && (
            <div className="lg:w-64">
              <label htmlFor="disease-filter" className="mb-2 block text-sm font-semibold text-gray-700">Phòng bệnh</label>
              <select
                id="disease-filter"
                value={diseaseId ?? ''}
                onChange={(e) => update({ disease: e.target.value ? Number(e.target.value) : null })}
                className="min-h-11 w-full rounded-lg border border-gray-400 bg-white px-3 text-base text-gray-900"
              >
                <option value="">Tất cả các bệnh</option>
                {catalog.data.diseases.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      <section aria-labelledby="vaccine-results" className="mt-6 border-t border-gray-200 pt-5">
        <h2 id="vaccine-results" className="sr-only">Kết quả</h2>

        {catalog.error && (
          <ErrorBanner
            message="Không tải được danh mục vắc xin. Kiểm tra kết nối mạng rồi thử lại."
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        )}

        {!catalog.error && !catalog.data && <LoadingState label="Đang tải danh mục vắc xin…" rows={3} />}

        {catalog.data && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              {/* Announced when the filters change. */}
              <p className="text-base text-gray-500" aria-live="polite">
                {hasFilter ? 'Tìm thấy ' : 'Có '}
                <span className="font-semibold text-gray-900">{filtered.length}</span> loại vắc xin
              </p>
              {hasFilter && (
                <button type="button" onClick={() => update({ q: '', category: null, disease: null })} className={linkBtn}>
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                  Xóa bộ lọc
                </button>
              )}
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                title={hasFilter ? 'Không có vắc xin nào khớp với lựa chọn của bạn.' : 'Hiện chưa có vắc xin nào.'}
                hint={hasFilter ? 'Thử từ khóa khác hoặc xóa bộ lọc.' : 'Vui lòng quay lại sau.'}
              />
            ) : (
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {filtered.map((v) => (
                  <VaccineCard key={v.id} vaccine={v} detail={catalog.data!.details.get(v.id)} />
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  )
}
