import { get, post } from './client'
import type { Gender } from '../types/enums'

export interface LoginRequest {
  phone: string
  password: string
}

export interface RegisterRequest {
  phone: string
  password: string
  fullName: string
  email?: string
  /** yyyy-mm-dd */
  dateOfBirth: string
  gender: Gender
  /** 12 digits */
  idCardNumber: string
  provinceCode: string
}

export interface ProvinceOption {
  code: string
  name: string
}

/** Public list for the sign-up form (BE: GET /administrative-units/provinces). */
export const getProvinces = () => get<ProvinceOption[]>('/administrative-units/provinces')

export interface LoginResponse {
  token: string
  role: string
}

export const login = (data: LoginRequest) =>
  post<LoginResponse>('/auth/login', data)

export const register = (data: RegisterRequest) =>
  post<null>('/auth/register', data)

export const logout = () =>
  post<null>('/auth/logout')
