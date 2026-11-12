import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import FacilityDetailPage from './FacilityDetailPage'

const FACILITY = {
  id: 7, name: 'Trung tâm Ba Đình', facilityType: 'VACCINATION_CENTER', address: '78 Giải Phóng',
  provinceCode: '01', provinceName: 'Hà Nội', wardCode: '', wardName: '', phone: '0243',
  openingHours: '7:30–17:00', active: true, createdAt: '', updatedAt: '',
}
const getFacility = vi.fn()
const getFacilityVaccines = vi.fn()
vi.mock('@/lib/api/facilities', () => ({
  getFacility: (id: number) => getFacility(id),
  getFacilityVaccines: (id: number) => getFacilityVaccines(id),
}))

function renderAt(url: string) {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes><Route path="/facilities/:id" element={<FacilityDetailPage />} /></Routes>
    </MemoryRouter>,
  )
}

describe('FacilityDetailPage', () => {
  it('shows vaccines with price and a booking link that preselects the facility', async () => {
    getFacility.mockResolvedValue(FACILITY)
    getFacilityVaccines.mockResolvedValue([
      { vaccineId: 3, vaccineName: 'Bexsero', category: 'CHILD', totalDoses: 2, minPrice: 850000, maxPrice: 850000 },
    ])
    renderAt('/facilities/7')
    expect(await screen.findByRole('heading', { level: 1, name: 'Trung tâm Ba Đình' })).toBeInTheDocument()
    expect(await screen.findByText('850.000 đ')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Đặt lịch tại đây để tiêm Bexsero tại Trung tâm Ba Đình/ }))
      .toHaveAttribute('href', '/citizen/book?vaccineId=3&facilityId=7')
  })

  it('hides the vaccine list quietly when the BE has no such endpoint', async () => {
    getFacility.mockResolvedValue(FACILITY)
    getFacilityVaccines.mockRejectedValue(new Error('500'))
    renderAt('/facilities/7')
    expect(await screen.findByText(/chưa hiển thị được danh sách vắc xin/)).toBeInTheDocument()
  })

  it('says not found for a non-numeric id without calling the BE', async () => {
    getFacility.mockClear()
    renderAt('/facilities/abc')
    expect(await screen.findByRole('heading', { name: 'Không tìm thấy cơ sở' })).toBeInTheDocument()
    expect(getFacility).not.toHaveBeenCalled()
  })
})
