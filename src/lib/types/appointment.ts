import type { AppointmentStatus } from './enums'

export interface AppointmentSummary {
  id: number
  vaccineName: string
  facilityName: string
  preferredDate: string
  status: AppointmentStatus
}

export interface AppointmentResponse {
  id: number
  citizenId: number
  citizenName: string
  vaccineId: number
  vaccineName: string
  facilityId: number
  facilityName: string
  preferredDate: string
  status: AppointmentStatus
  createdAt: string
}

export interface AppointmentStatusHistory {
  id: number
  fromStatus: AppointmentStatus
  toStatus: AppointmentStatus
  reason: string | null
  changedByName: string
  changedAt: string
}
