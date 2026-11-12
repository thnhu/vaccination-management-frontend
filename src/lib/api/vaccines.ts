import { get, post, patch } from './client'
import type { VaccineAvailability, VaccineResponse, VaccineSummary, DoseSchedule } from '../types/vaccine'

export const getAllVaccines = () =>
  get<VaccineSummary[]>('/vaccines')

export const getVaccine = (id: number) =>
  get<VaccineResponse>(`/vaccines/${id}`)

/** Public: facilities that can give this vaccine today, with the price range at each. */
export const getVaccineAvailability = (id: number) =>
  get<VaccineAvailability[]>(`/vaccines/${id}/availability`)

export const createVaccine = (data: { name: string; category: string }) =>
  post<VaccineResponse>('/vaccines', data)

/** Partial update: omitted/null = unchanged; for the text fields an empty string clears the value. */
export interface UpdateVaccineData {
  name?: string
  category?: string
  manufacturerId?: number
  description?: string
  minAgeMonths?: number
  maxAgeMonths?: number
  route?: string
  contraindications?: string
  precautions?: string
  sideEffects?: string
  storage?: string
  interactions?: string
  scheduleNotes?: string
}

export const updateVaccine = (id: number, data: UpdateVaccineData) =>
  patch<VaccineResponse>(`/vaccines/${id}`, data)

export const deactivateVaccine = (id: number) =>
  patch<VaccineResponse>(`/vaccines/${id}/deactivate`)

export const addDoseSchedule = (id: number, data: { doseNumber: number; daysAfterPrevious: number | null }) =>
  post<VaccineResponse>(`/vaccines/${id}/dose-schedules`, data)

export const assignDisease = (id: number, diseaseId: number) =>
  post<VaccineResponse>(`/vaccines/${id}/diseases`, { diseaseId })

export type { DoseSchedule }
