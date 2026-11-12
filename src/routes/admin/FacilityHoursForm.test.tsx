import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FacilityResponse } from '@/lib/api/facilities'
import FacilityHoursForm from './FacilityHoursForm'

const updateFacility = vi.fn()
vi.mock('@/lib/api/facilities', () => ({ updateFacility: (...a: unknown[]) => updateFacility(...a) }))

const FACILITY = {
  id: 4, name: 'Cơ sở A', facilityType: 'VACCINATION_CENTER', address: 'x', provinceCode: '01', provinceName: 'Hà Nội',
  wardCode: '', wardName: '', phone: null, openingHours: '7:30–17:00', active: true, createdAt: '', updatedAt: '',
} as FacilityResponse

beforeEach(() => updateFacility.mockReset())

describe('FacilityHoursForm', () => {
  it('saves the trimmed text and reports the updated facility', async () => {
    updateFacility.mockResolvedValue({ ...FACILITY, openingHours: '8:00–16:00' })
    const onSaved = vi.fn()
    render(<FacilityHoursForm facility={FACILITY} onSaved={onSaved} />)
    const input = screen.getByLabelText('Giờ mở cửa', { selector: 'input' })
    await userEvent.clear(input)
    await userEvent.type(input, '  8:00–16:00 ')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu giờ mở cửa' }))
    expect(updateFacility).toHaveBeenCalledWith(4, { openingHours: '8:00–16:00' })
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ openingHours: '8:00–16:00' }))
    expect(await screen.findByText('Đã lưu giờ mở cửa.')).toBeInTheDocument()
  })

  it('sends an empty string to clear, and does nothing when unchanged', async () => {
    updateFacility.mockResolvedValue({ ...FACILITY, openingHours: null })
    render(<FacilityHoursForm facility={FACILITY} onSaved={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Lưu giờ mở cửa' }))
    expect(updateFacility).not.toHaveBeenCalled()

    await userEvent.clear(screen.getByLabelText('Giờ mở cửa', { selector: 'input' }))
    await userEvent.click(screen.getByRole('button', { name: 'Lưu giờ mở cửa' }))
    expect(updateFacility).toHaveBeenCalledWith(4, { openingHours: '' })
    expect(await screen.findByText('Đã xóa giờ mở cửa.')).toBeInTheDocument()
  })
})
