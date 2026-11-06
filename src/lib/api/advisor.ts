import { get, post } from './client'
import type { RecommendationStatus } from '../types/enums'

export interface ChatRequest {
  message: string
  sessionId: string | null
}

export interface ChatResponse {
  response: string
  sessionId: string
}

export interface RecommendationItem {
  vaccineId: number
  vaccineName: string
  currentDoseNumber: number
  nextDoseNumber: number | null
  earliestDate: string | null
  status: RecommendationStatus
}

export interface AvailableSlot {
  facilityId: number
  facilityName: string
  date: string
  maxSlots: number
  bookedSlots: number
  availableSlots: number
}

export const chat = (data: ChatRequest) =>
  post<ChatResponse>('/advisor/chat', data)

export const getRecommendations = () =>
  get<RecommendationItem[]>('/advisor/recommendations')

export const getAvailableSlots = (facilityId: number, startDate: string, endDate: string) =>
  get<AvailableSlot[]>('/advisor/available-slots', { facilityId, startDate, endDate })
