import { get, post, patch } from './client'
import type { VaccineBatchResponse } from '../types/batch'

export interface BatchIntakeRequest {
  vaccineId: number
  batchNumber: string
  quantity: number
  expiryDate: string
  receivedDate: string
  manufacturedDate?: string
  manufacturerId?: number
  supplierId?: number
  price?: number
}

export const getFacilityBatches = (facilityId: number) =>
  get<VaccineBatchResponse[]>(`/facilities/${facilityId}/batches`)

export const importBatch = (facilityId: number, data: BatchIntakeRequest) =>
  post<VaccineBatchResponse>(`/facilities/${facilityId}/batches`, data)

export const recallBatch = (batchId: number) =>
  patch<VaccineBatchResponse>(`/batches/${batchId}/recall`)
