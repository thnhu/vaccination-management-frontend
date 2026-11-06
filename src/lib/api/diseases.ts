import { get, post, patch } from './client'

export interface DiseaseResponse {
  id: number
  name: string
  icd10Code: string
  active: boolean
}

export const getAllDiseases = () =>
  get<DiseaseResponse[]>('/diseases')

export const getDisease = (id: number) =>
  get<DiseaseResponse>(`/diseases/${id}`)

export const createDisease = (data: { name: string; icd10Code: string }) =>
  post<DiseaseResponse>('/diseases', data)

export const updateDisease = (id: number, data: { name?: string; icd10Code?: string }) =>
  patch<DiseaseResponse>(`/diseases/${id}`, data)

export const deactivateDisease = (id: number) =>
  patch<DiseaseResponse>(`/diseases/${id}/deactivate`)
