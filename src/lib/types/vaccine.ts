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
}

export interface VaccineResponse extends VaccineSummary {
  doseSchedules: DoseSchedule[]
  diseases: Disease[]
  createdAt: string
  updatedAt: string
}
