import { create } from 'zustand'
import type { AppointmentSummary } from '@/lib/types/appointment'
import type { VaccineBatchResponse } from '@/lib/types/batch'

// AppointmentSummary (not the fuller AppointmentResponse) is what /appointments/today
// actually returns — it lacks facilityId/vaccineId, so BatchSelectStep must resolve
// those via a facility picker + name match. See FRONTEND_PROGRESS.md for the gap.
export type FlowAppointment = AppointmentSummary

interface RecordFlowState {
  step: 1 | 2 | 3
  appointment: FlowAppointment | null
  selectedBatch: VaccineBatchResponse | null
  setStep: (step: 1 | 2 | 3) => void
  setAppointment: (a: FlowAppointment) => void
  setSelectedBatch: (b: VaccineBatchResponse) => void
  reset: () => void
}

export const useRecordFlow = create<RecordFlowState>((set) => ({
  step: 1,
  appointment: null,
  selectedBatch: null,
  setStep: (step) => set({ step }),
  setAppointment: (appointment) => set({ appointment }),
  setSelectedBatch: (selectedBatch) => set({ selectedBatch }),
  reset: () => set({ step: 1, appointment: null, selectedBatch: null }),
}))
