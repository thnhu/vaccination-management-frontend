import type { AppointmentStatus } from './enums'

export interface AppointmentSummary {
  id: number
  vaccineName: string
  facilityName: string
  preferredDate: string
  status: AppointmentStatus
  /** Not returned by GET /appointments/today yet (C16). Shown when the BE adds them. */
  citizenId?: number
  citizenName?: string
  citizenPhone?: string
  /** yyyy-mm-dd. Identity check = full name + date of birth (+ ID/phone), see docs/FE_BE_INTEGRATION.md C16. */
  citizenDateOfBirth?: string
  citizenGender?: 'MALE' | 'FEMALE' | 'OTHER'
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
