import { get, patch } from './client'
import type { Gender } from '../types/enums'

export interface CitizenProfileResponse {
  userId: number
  phone: string
  email: string | null
  fullName: string
  idCardNumber: string | null
  dateOfBirth: string
  gender: Gender
  address: string | null
  provinceCode: string | null
  provinceName: string | null
  wardCode: string | null
  wardName: string | null
}

export interface UpdateProfileRequest {
  gender?: Gender
  address?: string
  provinceCode?: string
  wardCode?: string
}

export const getMyProfile = () =>
  get<CitizenProfileResponse>('/citizens/me')

export const updateMyProfile = (data: UpdateProfileRequest) =>
  patch<CitizenProfileResponse>('/citizens/me', data)
