import { useEffect, useState } from 'react'
import { getAllVaccines, getVaccine } from '@/lib/api/vaccines'
import type { Disease, VaccineSummary } from '@/lib/types/vaccine'

/** A catalogue entry whose `diseases` is always filled in. */
export type CatalogVaccine = VaccineSummary & { diseases: Disease[] }

export type VaccineCatalog = {
  /** Active vaccines, sorted by name. */
  vaccines: CatalogVaccine[]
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
        const active = all.filter((v) => v.active).sort((a, b) => a.name.localeCompare(b.name, 'vi'))
        // The BE now sends diseases with the list (C20). An older BE does not: only then fetch each
        // detail; a failed detail just leaves that vaccine without diseases.
        const vaccines: CatalogVaccine[] = await Promise.all(
          active.map(async (v) => {
            if (v.diseases) return { ...v, diseases: v.diseases }
            try {
              return { ...v, diseases: (await getVaccine(v.id)).diseases }
            } catch {
              return { ...v, diseases: [] }
            }
          }),
        )

        const byId = new Map<number, Disease>()
        vaccines.forEach((v) => v.diseases.forEach((d) => byId.set(d.id, d)))
        const diseases = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'))

        if (!cancelled) setData({ vaccines, diseases })
      })
      .catch(() => { if (!cancelled) setError(true) })
    return () => { cancelled = true }
  }, [reloadKey])

  return { data, error }
}
