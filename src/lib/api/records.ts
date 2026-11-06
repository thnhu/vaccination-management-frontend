import { get, post, patch } from './client'
import type { VaccinationRecordResponse } from '../types/record'
import type { ReactionSeverity, ReportSource } from '../types/enums'

export type DataSource = 'PAPER_BOOK' | 'LAB_RESULT' | 'SELF_REPORT'

export interface RetrospectiveRecordRequest {
  citizenId: number
  vaccineId: number
  batchNumber?: string
  administeredAt: string
  dataSource: DataSource
  reactions?: ReactionRequest[]
}

export interface ReactionRequest {
  symptom: string
  severity: ReactionSeverity
  onsetAt: string
  resolvedAt?: string
  reportSource: ReportSource
}

export interface RecordVaccinationRequest {
  appointmentId: number
  batchId: number
  reactions?: ReactionRequest[]
}

export const recordVaccination = (data: RecordVaccinationRequest) =>
  post<VaccinationRecordResponse>('/vaccination-records', data)

export const getCitizenRecords = (citizenId: number) =>
  get<VaccinationRecordResponse[]>(`/citizens/${citizenId}/vaccination-records`)

export const invalidateRecord = (id: number, reason: string) =>
  patch<VaccinationRecordResponse>(`/vaccination-records/${id}/invalidate`, { reason })

export const recordRetrospective = (data: RetrospectiveRecordRequest) =>
  post<VaccinationRecordResponse>('/vaccination-records/retrospective', data)
