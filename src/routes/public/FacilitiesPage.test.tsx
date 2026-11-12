import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { FacilityResponse } from '@/lib/api/facilities'
import FacilitiesPage from './FacilitiesPage'

const base = { facilityType: 'VACCINATION_CENTER', active: true, createdAt: '', updatedAt: '', wardCode: '', phone: null }
const FACILITIES: FacilityResponse[] = [
  { ...base, id: 1, name: 'Trung tâm Ba Đình', address: '78 Giải Phóng', provinceCode: '01', provinceName: 'Hà Nội', wardName: 'Phường Ba Đình', phone: '0243' },
  { ...base, id: 2, name: 'Trung tâm Bến Nghé', address: '201B Nguyễn Chí Thanh', provinceCode: '79', provinceName: 'Hồ Chí Minh', wardName: 'Phường Bến Nghé' },
  { ...base, id: 3, name: 'Trung tâm Cầu Giấy', address: '1 Xuân Thủy', provinceCode: '01', provinceName: 'Hà Nội', wardName: 'Phường Cầu Giấy' },
  { ...base, id: 4, name: 'Đã đóng', address: 'x', provinceCode: '01', provinceName: 'Hà Nội', wardName: '', active: false },
]

vi.mock('@/lib/api/facilities', () => ({ getAllFacilities: () => Promise.resolve(FACILITIES) }))

function renderAt(url: string) {
  render(<MemoryRouter initialEntries={[url]}><FacilitiesPage /></MemoryRouter>)
}
const names = () => screen.queryAllByRole('heading', { level: 4 }).map((h) => h.textContent)

describe('FacilitiesPage', () => {
  it('lists active facilities grouped by province', async () => {
    renderAt('/facilities')
    expect(await screen.findByRole('heading', { level: 3, name: /Hà Nội/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: /Hồ Chí Minh/ })).toBeInTheDocument()
    expect(names()).toEqual(['Trung tâm Ba Đình', 'Trung tâm Cầu Giấy', 'Trung tâm Bến Nghé'])
    expect(screen.getByRole('link', { name: /Gọi Trung tâm Ba Đình/ })).toHaveAttribute('href', 'tel:0243')
  })

  it('filters by province (?province=) and by text without diacritics (?q=)', async () => {
    renderAt('/facilities?province=79')
    await screen.findByText('Trung tâm Bến Nghé')
    expect(names()).toEqual(['Trung tâm Bến Nghé'])

    await userEvent.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }))
    await userEvent.type(screen.getByLabelText(/Tìm theo tên cơ sở/), 'cau giay{Enter}')
    expect(names()).toEqual(['Trung tâm Cầu Giấy'])
  })

  it('shows an empty state with no match', async () => {
    renderAt('/facilities?q=zzz')
    expect(await screen.findByText('Không có cơ sở nào khớp với lựa chọn của bạn.')).toBeInTheDocument()
  })
})
