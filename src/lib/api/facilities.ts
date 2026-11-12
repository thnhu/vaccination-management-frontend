import { get, post, patch } from './client'
import type { FacilityVaccine } from '../types/vaccine'

export interface FacilityResponse {
  id: number
  name: string
  facilityType: string
  address: string
  provinceCode: string
  provinceName: string
  wardCode: string
  wardName: string
  phone: string | null
  /** Free text, e.g. "7:30–17:00, thứ 2 – chủ nhật" (BE `feature/public-catalog`). */
  openingHours?: string | null
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface FacilityCapacityResponse {
  id: number
  facilityId: number
  maxSlotsPerDay: number
  effectiveFrom: string
}

export const getAllFacilities = () =>
  get<FacilityResponse[]>('/facilities')

export const getFacility = (id: number) =>
  get<FacilityResponse>(`/facilities/${id}`)

// BE gap C13: POST /facilities is not implemented in the BE. No UI calls this yet — do not wire one up until it exists.
export const createFacility = (data: unknown) =>
  post<FacilityResponse>('/facilities', data)

export const updateFacility = (id: number, data: unknown) =>
  patch<FacilityResponse>(`/facilities/${id}`, data)

export const deactivateFacility = (id: number) =>
  patch<FacilityResponse>(`/facilities/${id}/deactivate`)

export const addCapacity = (id: number, data: { maxSlotsPerDay: number; effectiveFrom: string }) =>
  post<FacilityCapacityResponse>(`/facilities/${id}/capacity`, data)

export const getCurrentCapacity = (id: number) =>
  get<FacilityCapacityResponse>(`/facilities/${id}/capacity`)

/** Public: vaccines this facility can give today, with the price range of each. */
export const getFacilityVaccines = (id: number) =>
  get<FacilityVaccine[]>(`/facilities/${id}/vaccines`)
