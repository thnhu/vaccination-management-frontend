import { get, post, patch } from './client'

export interface ManufacturerResponse {
  id: number
  name: string
  countryOfOrigin?: string | null
  active?: boolean
}

export const getAllManufacturers = () =>
  get<ManufacturerResponse[]>('/manufacturers')

export const getManufacturer = (id: number) =>
  get<ManufacturerResponse>(`/manufacturers/${id}`)

export const createManufacturer = (data: { name: string }) =>
  post<ManufacturerResponse>('/manufacturers', data)

export const updateManufacturer = (id: number, data: { name?: string; active?: boolean }) =>
  patch<ManufacturerResponse>(`/manufacturers/${id}`, data)
