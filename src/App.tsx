import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '@/lib/auth/useAuth'

import LoginPage from '@/routes/auth/LoginPage'
import RegisterPage from '@/routes/auth/RegisterPage'
import InternalLoginPage from '@/routes/internal/InternalLoginPage'
import MyAccount from '@/routes/internal/MyAccount'

import AppShell from '@/components/layout/AppShell'
import PublicLayout from '@/components/layout/PublicLayout'
import HomePage from '@/routes/public/HomePage'
import VaccinesPage from '@/routes/public/VaccinesPage'
import VaccineDetailPage from '@/routes/public/VaccineDetailPage'
import FacilityDetailPage from '@/routes/public/FacilityDetailPage'
import FacilitiesPage from '@/routes/public/FacilitiesPage'
import ProtectedRoute from '@/components/layout/ProtectedRoute'

// Citizen
import CitizenHome from '@/routes/citizen/Home'
import VaccineList from '@/routes/citizen/VaccineList'
import BookAppointment from '@/routes/citizen/BookAppointment'
import MyAppointments from '@/routes/citizen/MyAppointments'
import VaccinationHistory from '@/routes/citizen/VaccinationHistory'
import AdvisorChat from '@/routes/citizen/AdvisorChat'
import MyProfile from '@/routes/citizen/MyProfile'

// Staff
import TodayQueue from '@/routes/staff/TodayQueue'
import RecordVaccination from '@/routes/staff/RecordVaccination'
import RecordCorrection from '@/routes/staff/RecordCorrection'

// Admin
import Overview from '@/routes/admin/Overview'
import VaccineCatalog from '@/routes/admin/VaccineCatalog'
import InventoryDashboard from '@/routes/admin/InventoryDashboard'
import BatchIntake from '@/routes/admin/BatchIntake'
import CapacityConfig from '@/routes/admin/CapacityConfig'

// Public home for visitors and citizens; staff/admin have no use for it and go straight to their work area.
function HomeRoute() {
  const { role, isAuthenticated } = useAuth()
  if (isAuthenticated && role === 'MEDICAL_STAFF') return <Navigate to="/staff/queue" replace />
  if (isAuthenticated && role === 'FACILITY_ADMIN') return <Navigate to="/admin" replace />
  return <HomePage />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/internal/login" element={<InternalLoginPage />} />

        {/* Public site (no sign-in) */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomeRoute />} />
          <Route path="/vaccines" element={<VaccinesPage />} />
          <Route path="/vaccines/:id" element={<VaccineDetailPage />} />
          <Route path="/facilities" element={<FacilitiesPage />} />
          <Route path="/facilities/:id" element={<FacilityDetailPage />} />
        </Route>

        {/* Citizen */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['CITIZEN']}>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route path="/citizen" element={<CitizenHome />} />
          <Route path="/citizen/vaccines" element={<VaccineList />} />
          <Route path="/citizen/book" element={<BookAppointment />} />
          <Route path="/citizen/appointments" element={<MyAppointments />} />
          <Route path="/citizen/history" element={<VaccinationHistory />} />
          <Route path="/citizen/advisor" element={<AdvisorChat />} />
          <Route path="/citizen/profile" element={<MyProfile />} />
        </Route>

        {/* Staff */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['MEDICAL_STAFF']}>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route path="/staff/queue" element={<TodayQueue />} />
          <Route path="/staff/record" element={<RecordVaccination />} />
          <Route path="/staff/correction" element={<RecordCorrection />} />
          <Route path="/staff/account" element={<MyAccount />} />
        </Route>

        {/* Admin */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['FACILITY_ADMIN']}>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route path="/admin" element={<Overview />} />
          <Route path="/admin/vaccines" element={<VaccineCatalog />} />
          <Route path="/admin/inventory" element={<InventoryDashboard />} />
          <Route path="/admin/batch-intake" element={<BatchIntake />} />
          <Route path="/admin/capacity" element={<CapacityConfig />} />
          <Route path="/admin/account" element={<MyAccount />} />
        </Route>

        {/* Fallback */}
        <Route path="/unauthorized" element={
          <div className="flex min-h-screen items-center justify-center text-gray-500">
            Bạn không có quyền truy cập trang này.
          </div>
        } />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
