import type { VaccinationRecordStatus, ReactionSeverity, ReportSource } from './enums'

export interface VaccinationReaction {
  id: number
  symptom: string
  severity: ReactionSeverity
  onsetAt: string
  resolvedAt: string | null
  reportSource: ReportSource
  reportedAt: string
}

export interface VaccinationRecordResponse {
  id: number
  citizenId: number
  citizenName: string
  vaccineId: number
  vaccineName: string
  facilityId: number
  facilityName: string
  batchNumber: string
  doseNumber: number
  administeredAt: string
  status: VaccinationRecordStatus
  correctionReason: string | null
  replacesRecordId: number | null
  createdAt: string
  reactions: VaccinationReaction[]
}
