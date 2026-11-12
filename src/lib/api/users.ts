import { get } from './client'
import type { UserRole } from '../types/enums'

/** GET /users/me — account of the signed-in user. Staff fields are present only for MEDICAL_STAFF (C17). */
export interface UserMeResponse {
  userId: number
  fullName: string
  phone: string
  email: string | null
  role: UserRole
  active: boolean
  /** ISO date-time */
  createdAt: string | null
  staffCode?: string
  specialization?: string
  facilityId?: number
  facilityName?: string
  facilityAddress?: string
  facilityPhone?: string
  facilityProvince?: string
}

export const getMe = () => get<UserMeResponse>('/users/me')
