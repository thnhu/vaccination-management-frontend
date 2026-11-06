import { post } from './client'

export interface LoginRequest {
  phone: string
  password: string
}

export interface RegisterRequest {
  phone: string
  password: string
  fullName: string
  email?: string
}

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
