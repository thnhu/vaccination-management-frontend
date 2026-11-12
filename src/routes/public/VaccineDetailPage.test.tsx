import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '@/lib/auth/authStore'
import type { VaccineResponse } from '@/lib/types/vaccine'
import VaccineDetailPage from './VaccineDetailPage'

const ENGERIX: VaccineResponse = {
  id: 3, name: 'Engerix-B', category: 'ALL_AGES', totalDoses: 3, active: true,
  diseases: [{ id: 3, name: 'Viêm gan B' }],
  doseSchedules: [
    { doseNumber: 1, daysAfterPrevious: null },
    { doseNumber: 2, daysAfterPrevious: 30 },
    { doseNumber: 3, daysAfterPrevious: 150 },
  ],
  createdAt: '', updatedAt: '',
}

const getVaccine = vi.fn()
const getVaccineAvailability = vi.fn()
vi.mock('@/lib/api/vaccines', () => ({
  getVaccine: (id: number) => getVaccine(id),
  getVaccineAvailability: (id: number) => getVaccineAvailability(id),
  getAllVaccines: () => Promise.resolve([]),
}))
vi.mock('@/lib/api/facilities', () => ({ getAllFacilities: () => Promise.resolve([]) }))

function renderAt(url: string) {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes><Route path="/vaccines/:id" element={<VaccineDetailPage />} /></Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  getVaccine.mockReset()
  getVaccineAvailability.mockReset()
  getVaccineAvailability.mockResolvedValue([])
  useAuthStore.setState({ token: null, role: null, userId: null })
})

describe('VaccineDetailPage', () => {
  it('shows diseases, the dose timeline and a booking link', async () => {
    getVaccine.mockResolvedValue(ENGERIX)
    renderAt('/vaccines/3')
    expect(await screen.findByRole('heading', { level: 1, name: 'Vắc xin Engerix-B' })).toBeInTheDocument()
    expect(screen.getByText('Ít nhất 1 tháng sau mũi 1')).toBeInTheDocument()
    expect(screen.getByText('Ít nhất 5 tháng sau mũi 2')).toBeInTheDocument()
    expect(screen.getByText('Sớm nhất khoảng 6 tháng sau mũi 1')).toBeInTheDocument()
    const links = screen.getAllByRole('link', { name: /Đặt lịch tiêm/ })
    links.forEach((l) => expect(l).toHaveAttribute('href', '/citizen/book?vaccineId=3'))
    // Visitors are told they need an account, with a register link that returns to booking.
    expect(screen.getByRole('link', { name: 'Tạo tài khoản' })).toHaveAttribute(
      'href', '/register?next=%2Fcitizen%2Fbook%3FvaccineId%3D3',
    )
  })

  it('shows the medical content sections, origin and age range', async () => {
    getVaccine.mockResolvedValue({
      ...ENGERIX,
      manufacturerName: 'GSK Biologicals SA', countryOfOrigin: 'Bỉ', minAgeMonths: 0,
      description: 'Vắc xin viêm gan B tái tổ hợp.',
      route: 'Tiêm bắp',
      precautions: '- Hoãn tiêm khi đang sốt\n- Không tiêm vào mông',
      scheduleNotes: 'Trẻ sơ sinh:\n- Phác đồ 0 – 1 – 6 tháng',
    })
    renderAt('/vaccines/3')
    expect(await screen.findByRole('heading', { level: 1, name: 'Vắc xin Engerix-B (Bỉ)' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Thận trọng khi sử dụng' })).toBeInTheDocument()
    expect(screen.getByText('Không tiêm vào mông').tagName).toBe('LI')
    expect(screen.getByRole('heading', { level: 3, name: 'Theo nhóm tuổi' })).toBeInTheDocument()
    expect(screen.getAllByText('GSK Biologicals SA – Bỉ').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Mọi lứa tuổi, từ sơ sinh').length).toBeGreaterThan(0)
    // Sections without content are not rendered.
    expect(screen.queryByRole('heading', { name: 'Tương tác thuốc' })).toBeNull()
  })

  it('lists facilities with their price and a per-facility booking link', async () => {
    getVaccine.mockResolvedValue(ENGERIX)
    getVaccineAvailability.mockResolvedValue([
      { facilityId: 2, facilityName: 'Cơ sở B', address: '1 A', provinceCode: '79', provinceName: 'HCM',
        phone: null, openingHours: '7:30–17:00', minPrice: 145000, maxPrice: 155000 },
    ])
    renderAt('/vaccines/3')
    expect(await screen.findByRole('heading', { level: 3, name: 'Cơ sở B' })).toBeInTheDocument()
    expect(screen.getByText('7:30–17:00')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Đặt lịch tại đây để tiêm Engerix-B tại Cơ sở B' }))
      .toHaveAttribute('href', '/citizen/book?vaccineId=3&facilityId=2')
  })

  it('falls back to the plain facility list when the availability API is missing (older BE)', async () => {
    getVaccine.mockResolvedValue(ENGERIX)
    getVaccineAvailability.mockRejectedValue(new Error('500'))
    renderAt('/vaccines/3')
    expect(await screen.findByText(/Trang chưa hiển thị được cơ sở nào đang có sẵn/)).toBeInTheDocument()
  })

  it('does not call the API for a non-numeric id', async () => {
    renderAt('/vaccines/abc')
    expect(await screen.findByRole('heading', { name: 'Không tìm thấy vắc xin' })).toBeInTheDocument()
    expect(getVaccine).not.toHaveBeenCalled()
  })

  it('shows "not found" on 404', async () => {
    const config = { headers: {} } as InternalAxiosRequestConfig
    getVaccine.mockRejectedValue(
      new AxiosError('nf', 'ERR_BAD_REQUEST', config, null, { status: 404, statusText: '', headers: {}, config, data: {} }),
    )
    renderAt('/vaccines/99999')
    expect(await screen.findByRole('heading', { name: 'Không tìm thấy vắc xin' })).toBeInTheDocument()
  })

  it('an inactive vaccine cannot be booked', async () => {
    getVaccine.mockResolvedValue({ ...ENGERIX, active: false })
    renderAt('/vaccines/3')
    expect(await screen.findByText(/không còn được cung cấp/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Đặt lịch tiêm/ })).toBeNull()
  })
})
