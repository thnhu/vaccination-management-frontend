import { get, post, patch } from './client'
import type { AppointmentResponse, AppointmentSummary, AppointmentStatusHistory } from '../types/appointment'

export const bookAppointment = (data: { vaccineId: number; facilityId: number; preferredDate: string }) =>
  post<AppointmentResponse>('/appointments', data)

export const getMyAppointments = () =>
  get<AppointmentSummary[]>('/appointments/my')

export const getTodayAppointments = () =>
  get<AppointmentSummary[]>('/appointments/today')

export const getAppointmentHistory = (id: number) =>
  get<AppointmentStatusHistory[]>(`/appointments/${id}/history`)

export const cancelAppointment = (id: number, reason: string) =>
  patch<AppointmentResponse>(`/appointments/${id}/cancel`, { reason })

export const markNoShow = (id: number) =>
  patch<AppointmentResponse>(`/appointments/${id}/no-show`)
