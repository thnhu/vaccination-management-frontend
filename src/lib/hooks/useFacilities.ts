import { useEffect, useState } from 'react'
import { getAllFacilities, type FacilityResponse } from '@/lib/api/facilities'

/** Active facilities, sorted by province then name. Pass a changing `reloadKey` to retry. */
export function useFacilities(reloadKey: number) {
  const [data, setData] = useState<FacilityResponse[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    setData(null)
    setError(false)
    getAllFacilities()
      .then((all) => {
        if (cancelled) return
        setData(
          all
            .filter((f) => f.active)
            .sort((a, b) =>
              (a.provinceName ?? '').localeCompare(b.provinceName ?? '', 'vi') || a.name.localeCompare(b.name, 'vi'),
            ),
        )
      })
      .catch(() => { if (!cancelled) setError(true) })
    return () => { cancelled = true }
  }, [reloadKey])

  return { data, error }
}
