import type { VaccineCategory } from './enums'

export interface DoseSchedule {
  doseNumber: number
  daysAfterPrevious: number | null
}

export interface Disease {
  id: number
  name: string
  icd10Code?: string
}

export interface VaccineSummary {
  id: number
  name: string
  category: VaccineCategory
  totalDoses: number
  active: boolean
  // Public catalogue fields (BE `feature/public-catalog`, C20/C21). Optional so an older BE still works.
  diseases?: Disease[]
  manufacturerName?: string | null
  countryOfOrigin?: string | null
  minAgeMonths?: number | null
  maxAgeMonths?: number | null
  /** Price range over usable stock (ACTIVE, not expired, remaining > 0); null = not in stock anywhere. */
  minPrice?: number | null
  maxPrice?: number | null
  availableFacilityCount?: number
}

export interface VaccineResponse extends Omit<VaccineSummary, 'diseases'> {
  doseSchedules: DoseSchedule[]
  diseases: Disease[]
  manufacturerId?: number | null
  description?: string | null
  route?: string | null
  contraindications?: string | null
  precautions?: string | null
  sideEffects?: string | null
  storage?: string | null
  interactions?: string | null
  /** Regimen by age group, incl. boosters — display only (booking uses doseSchedules). */
  scheduleNotes?: string | null
  createdAt: string
  updatedAt: string
}

/** GET /vaccines/{id}/availability — a facility that can give the vaccine today. */
export interface VaccineAvailability {
  facilityId: number
  facilityName: string
  address: string
  provinceCode: string
  provinceName: string
  phone: string | null
  openingHours: string | null
  minPrice: number | null
  maxPrice: number | null
}

/** GET /facilities/{id}/vaccines — a vaccine the facility can give today. */
export interface FacilityVaccine {
  vaccineId: number
  vaccineName: string
  category: VaccineCategory
  totalDoses: number
  minPrice: number | null
  maxPrice: number | null
}
