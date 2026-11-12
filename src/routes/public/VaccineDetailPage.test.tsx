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
vi.mock('@/lib/api/vaccines', () => ({
  getVaccine: (id: number) => getVaccine(id),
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
  useAuthStore.setState({ token: null, role: null, userId: null })
})

describe('VaccineDetailPage', () => {
  it('shows diseases, the dose timeline and a booking link', async () => {
    getVaccine.mockResolvedValue(ENGERIX)
    renderAt('/vaccines/3')
    expect(await screen.findByRole('heading', { level: 1, name: 'Engerix-B' })).toBeInTheDocument()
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
