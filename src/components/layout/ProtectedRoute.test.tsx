import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore } from '@/lib/auth/authStore'
import type { UserRole } from '@/lib/types/enums'
import ProtectedRoute from './ProtectedRoute'

function renderAt(allowed: UserRole[]) {
  return render(
    <MemoryRouter initialEntries={['/secret']}>
      <Routes>
        <Route path="/login" element={<p>login page</p>} />
        <Route path="/unauthorized" element={<p>unauthorized page</p>} />
        <Route element={<ProtectedRoute allowedRoles={allowed} />}>
          <Route path="/secret" element={<p>secret content</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  useAuthStore.setState({ token: null, role: null, userId: null })
})

describe('ProtectedRoute', () => {
  it('redirects anonymous users to /login', () => {
    renderAt(['CITIZEN'])
    expect(screen.getByText('login page')).toBeInTheDocument()
  })

  it('redirects a logged-in user with the wrong role to /unauthorized', () => {
    useAuthStore.setState({ token: 't', role: 'CITIZEN', userId: 1 })
    renderAt(['FACILITY_ADMIN'])
    expect(screen.getByText('unauthorized page')).toBeInTheDocument()
  })

  it('renders the route for an allowed role', () => {
    useAuthStore.setState({ token: 't', role: 'MEDICAL_STAFF', userId: null })
    renderAt(['MEDICAL_STAFF', 'FACILITY_ADMIN'])
    expect(screen.getByText('secret content')).toBeInTheDocument()
  })
})
