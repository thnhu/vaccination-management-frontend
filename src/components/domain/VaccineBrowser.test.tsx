import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { VaccineResponse, VaccineSummary } from '@/lib/types/vaccine'
import VaccineBrowser from './VaccineBrowser'

const SUMMARIES: VaccineSummary[] = [
  { id: 1, name: 'Comirnaty', category: 'ADULT', totalDoses: 2, active: true },
  { id: 2, name: 'Vaxigrip Tetra', category: 'ALL_AGES', totalDoses: 1, active: true },
  { id: 3, name: 'Engerix-B', category: 'ALL_AGES', totalDoses: 3, active: true },
  { id: 9, name: 'Old Vax', category: 'CHILD', totalDoses: 1, active: false },
]
const DISEASES: Record<number, { id: number; name: string }[]> = {
  1: [{ id: 1, name: 'COVID-19' }],
  2: [{ id: 2, name: 'Cúm mùa' }],
  3: [{ id: 3, name: 'Viêm gan B' }],
}

vi.mock('@/lib/api/vaccines', () => ({
  getAllVaccines: () => Promise.resolve(SUMMARIES),
  getVaccine: (id: number) =>
    Promise.resolve({
      ...SUMMARIES.find((v) => v.id === id)!,
      diseases: DISEASES[id] ?? [],
      doseSchedules: [],
      createdAt: '',
      updatedAt: '',
    } satisfies VaccineResponse),
}))

function renderAt(url: string) {
  render(
    <MemoryRouter initialEntries={[url]}>
      <VaccineBrowser title="Danh mục" intro="intro" />
    </MemoryRouter>,
  )
}

/** Vaccine names in the order the cards are shown (each card title is an h3). */
async function cardNames() {
  return screen.queryAllByRole('heading', { level: 3 }).map((h) => h.textContent)
}

describe('VaccineBrowser', () => {
  it('lists only active vaccines', async () => {
    renderAt('/vaccines')
    await screen.findByText('Comirnaty')
    expect(await cardNames()).toEqual(['Comirnaty', 'Engerix-B', 'Vaxigrip Tetra'])
  })

  it('searches by disease name without diacritics (?q=)', async () => {
    renderAt('/vaccines?q=viem%20gan')
    await screen.findByText('Engerix-B')
    expect(await cardNames()).toEqual(['Engerix-B'])
  })

  it('a target group includes all-ages vaccines (?category=CHILD)', async () => {
    renderAt('/vaccines?category=CHILD')
    await screen.findByText('Engerix-B')
    expect(await cardNames()).toEqual(['Engerix-B', 'Vaxigrip Tetra'])
  })

  it('filters by disease (?disease=) and can clear all filters', async () => {
    renderAt('/vaccines?disease=1')
    await screen.findByText('Comirnaty')
    expect(await cardNames()).toEqual(['Comirnaty'])

    await userEvent.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }))
    expect(await cardNames()).toEqual(['Comirnaty', 'Engerix-B', 'Vaxigrip Tetra'])
  })

  it('shows an empty state with no match', async () => {
    renderAt('/vaccines?q=zzz')
    expect(await screen.findByText('Không có vắc xin nào khớp với lựa chọn của bạn.')).toBeInTheDocument()
    const status = screen.getByText(/loại vắc xin/)
    expect(within(status).getByText('0')).toBeInTheDocument()
  })
})
