export type UserRole = 'CITIZEN' | 'MEDICAL_STAFF' | 'FACILITY_ADMIN'

export type VaccineCategory = 'CHILD' | 'ADULT' | 'PREGNANT_WOMEN' | 'ELDERLY' | 'ALL_AGES'

export type Gender = 'MALE' | 'FEMALE' | 'OTHER'

export type BatchStatus = 'ACTIVE' | 'DEPLETED' | 'EXPIRED' | 'RECALLED'

export type AppointmentStatus = 'SCHEDULED' | 'VACCINATED' | 'CANCELLED' | 'NO_SHOW'

export type VaccinationRecordStatus = 'VALID' | 'INVALID'

export type ReactionSeverity = 'MILD' | 'MODERATE' | 'SEVERE'

export type ReportSource = 'STAFF_OBSERVED' | 'CITIZEN_SELF_REPORT'

export type RecommendationStatus = 'PENDING' | 'INTERVAL_NOT_MET' | 'SERIES_COMPLETED'
