import { useEffect, useState } from 'react'
import { getAllVaccines, getVaccine } from '@/lib/api/vaccines'
import type { Disease, VaccineResponse, VaccineSummary } from '@/lib/types/vaccine'

export type VaccineCatalog = {
  /** Active vaccines, sorted by name. */
  vaccines: VaccineSummary[]
  /** Details (diseases, dose schedule) by vaccine id — missing if that one request failed. */
  details: Map<number, VaccineResponse>
  /** Every disease covered by at least one active vaccine, sorted by name. */
  diseases: Disease[]
}

/** Public vaccine catalogue. Pass a changing `reloadKey` to retry. */
export function useVaccineCatalog(reloadKey: number) {
  const [data, setData] = useState<VaccineCatalog | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    setData(null)
    setError(false)
    getAllVaccines()
      .then(async (all) => {
        const vaccines = all.filter((v) => v.active).sort((a, b) => a.name.localeCompare(b.name, 'vi'))
        // BE gap C20: GET /vaccines has no diseases or schedule, so fetch each detail. The list is small;
        // a failed detail only hides that vaccine's diseases, it does not fail the page.
        const settled = await Promise.allSettled(vaccines.map((v) => getVaccine(v.id)))
        const details = new Map<number, VaccineResponse>()
        settled.forEach((r) => { if (r.status === 'fulfilled') details.set(r.value.id, r.value) })

        const byId = new Map<number, Disease>()
        details.forEach((d) => d.diseases.forEach((x) => byId.set(x.id, x)))
        const diseases = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'))

        if (!cancelled) setData({ vaccines, details, diseases })
      })
      .catch(() => { if (!cancelled) setError(true) })
    return () => { cancelled = true }
  }, [reloadKey])

  return { data, error }
}
