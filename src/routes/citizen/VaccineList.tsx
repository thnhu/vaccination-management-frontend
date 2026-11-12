import { useEffect } from 'react'
import VaccineBrowser from '@/components/domain/VaccineBrowser'

/** Signed-in entry to booking: the same catalogue as the public /vaccines, inside the citizen shell. */
export default function VaccineList() {
  useEffect(() => {
    document.title = 'Chọn vắc xin – Sổ Tiêm Chủng'
  }, [])

  return (
    <VaccineBrowser
      title="Chọn vắc xin để đặt lịch"
      intro="Tìm hoặc lọc theo nhóm đối tượng, bệnh cần phòng. Bấm “Đặt lịch” để chọn cơ sở và ngày tiêm."
    />
  )
}
