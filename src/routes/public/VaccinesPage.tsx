import { useMetaDescription } from '@/lib/hooks/useMetaDescription'
import { useEffect } from 'react'
import VaccineBrowser from '@/components/domain/VaccineBrowser'

export default function VaccinesPage() {
  useMetaDescription('Danh mục vắc xin cho trẻ em, người lớn, phụ nữ mang thai và người cao tuổi: bệnh phòng ngừa, độ tuổi, giá và nơi tiêm.')
  useEffect(() => {
    document.title = 'Danh mục vắc xin – Sổ Tiêm Chủng'
  }, [])

  return (
    <div className="mx-auto w-full max-w-[70rem] px-4 py-8 md:px-8 lg:py-10">
      <VaccineBrowser
        title="Danh mục vắc xin"
        intro="Xem vắc xin phòng bệnh gì, dành cho ai và tiêm mấy mũi. Chọn một vắc xin để xem chi tiết hoặc đặt lịch tiêm."
      />
    </div>
  )
}
