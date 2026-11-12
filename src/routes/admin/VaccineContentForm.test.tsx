import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { VaccineResponse } from '@/lib/types/vaccine'
import VaccineContentForm from './VaccineContentForm'

const updateVaccine = vi.fn()
vi.mock('@/lib/api/vaccines', () => ({ updateVaccine: (...a: unknown[]) => updateVaccine(...a) }))

const VACCINE: VaccineResponse = {
  id: 5, name: 'Bexsero', category: 'CHILD', totalDoses: 2, active: true, doseSchedules: [], diseases: [],
  createdAt: '', updatedAt: '', route: 'Tiêm bắp', minAgeMonths: 2,
}
const MFRS = [{ id: 1, name: 'GSK', countryOfOrigin: 'Bỉ' }, { id: 2, name: 'Sanofi' }]

beforeEach(() => updateVaccine.mockReset().mockResolvedValue({}))

describe('VaccineContentForm', () => {
  it('sends text fields (empty string clears), chosen manufacturer and ages', async () => {
    const onSaved = vi.fn()
    render(<VaccineContentForm vaccine={VACCINE} manufacturers={MFRS} onSaved={onSaved} />)
    await userEvent.selectOptions(screen.getByLabelText('Nhà sản xuất'), '2')
    await userEvent.type(screen.getByLabelText('Đến'), '611')
    await userEvent.type(screen.getByLabelText('Mô tả'), 'Phòng não mô cầu B')
    await userEvent.click(screen.getByRole('button', { name: /Lưu thông tin công khai/ }))

    expect(updateVaccine).toHaveBeenCalledTimes(1)
    const [id, data] = updateVaccine.mock.calls[0]
    expect(id).toBe(5)
    expect(data).toMatchObject({ manufacturerId: 2, minAgeMonths: 2, maxAgeMonths: 611, description: 'Phòng não mô cầu B', route: 'Tiêm bắp', storage: '' })
    expect(onSaved).toHaveBeenCalled()
  })

  it('rejects min > max and non-numeric ages without calling the BE', async () => {
    render(<VaccineContentForm vaccine={VACCINE} manufacturers={MFRS} onSaved={vi.fn()} />)
    await userEvent.type(screen.getByLabelText('Đến'), '1')
    await userEvent.click(screen.getByRole('button', { name: /Lưu thông tin công khai/ }))
    expect(await screen.findByText('Tuổi tối thiểu không được lớn hơn tuổi tối đa.')).toBeInTheDocument()

    await userEvent.clear(screen.getByLabelText('Đến'))
    await userEvent.type(screen.getByLabelText('Đến'), 'abc')
    await userEvent.click(screen.getByRole('button', { name: /Lưu thông tin công khai/ }))
    expect(await screen.findByText(/số nguyên từ 0 đến 1500/)).toBeInTheDocument()
    expect(updateVaccine).not.toHaveBeenCalled()
  })

  it('hides the manufacturer field when the list is unavailable', () => {
    render(<VaccineContentForm vaccine={VACCINE} manufacturers={null} onSaved={vi.fn()} />)
    expect(screen.queryByLabelText('Nhà sản xuất')).not.toBeInTheDocument()
  })
})
