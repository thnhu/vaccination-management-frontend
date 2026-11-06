import type { BatchStatus } from './enums'

export interface VaccineBatchResponse {
  id: number
  vaccineId: number
  vaccineName: string
  facilityId: number
  facilityName: string
  batchNumber: string
  quantity: number
  remaining: number
  status: BatchStatus
  manufacturedDate: string | null
  expiryDate: string
  receivedDate: string
  manufacturerName: string | null
  supplierName: string | null
  price: number | null
  importedAt: string
  recalledAt: string | null
}
