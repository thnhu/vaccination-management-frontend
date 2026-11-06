import { useSearchParams } from 'react-router-dom'
import VerifyPatientStep from '@/flows/record-vaccination/VerifyPatientStep'
import BatchSelectStep from '@/flows/record-vaccination/BatchSelectStep'
import RecordVaccinationStep from '@/flows/record-vaccination/RecordVaccinationStep'
import { useRecordFlow } from '@/flows/record-vaccination/recordFlowStorage'

export default function RecordVaccination() {
  const [searchParams] = useSearchParams()
  const appointmentId = Number(searchParams.get('appointmentId'))
  const { step } = useRecordFlow()

  return (
    <div>
      {step === 1 && <VerifyPatientStep appointmentId={appointmentId} />}
      {step === 2 && <BatchSelectStep />}
      {step === 3 && <RecordVaccinationStep />}
    </div>
  )
}
