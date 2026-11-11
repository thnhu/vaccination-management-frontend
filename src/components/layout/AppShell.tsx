import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '@/lib/auth/useAuth'
import { logout } from '@/lib/api/auth'

const NAV_CITIZEN = [
  { to: '/citizen',              label: 'Trang chủ',        end: true },
  { to: '/citizen/vaccines',     label: 'Danh sách vắc xin', end: false },
  { to: '/citizen/book',         label: 'Đặt lịch tiêm',    end: false },
  { to: '/citizen/appointments', label: 'Lịch hẹn của tôi', end: false },
  { to: '/citizen/history',      label: 'Lịch sử tiêm',     end: false },
  { to: '/citizen/advisor',      label: 'Tư vấn AI',         end: false },
  { to: '/citizen/profile',      label: 'Hồ sơ cá nhân',    end: false },
]

const NAV_STAFF = [
  { to: '/staff/queue',      label: 'Danh sách hôm nay', end: false },
  { to: '/staff/record',     label: 'Ghi nhận tiêm',     end: false },
  { to: '/staff/correction', label: 'Đính chính',         end: false },
]

const NAV_ADMIN = [
  { to: '/admin',              label: 'Tổng quan',        end: true },
  { to: '/admin/vaccines',     label: 'Danh mục vaccine', end: false },
  { to: '/admin/inventory',    label: 'Tồn kho',          end: false },
  { to: '/admin/batch-intake', label: 'Nhập lô',          end: false },
  { to: '/admin/capacity',     label: 'Công suất',        end: false },
]

const ROLE_LABEL: Record<string, string> = {
  CITIZEN: 'Công dân',
  MEDICAL_STAFF: 'Nhân viên y tế',
  FACILITY_ADMIN: 'Quản trị viên',
}

export default function AppShell() {
  const { role, clearAuth } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const nav = role === 'CITIZEN' ? NAV_CITIZEN
    : role === 'MEDICAL_STAFF' ? NAV_STAFF
    : NAV_ADMIN

  async function handleLogout() {
    try { await logout() } catch { /* ignore */ }
    clearAuth()
    navigate('/login')
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 md:flex-row">
      {/* Mobile top bar */}
      <header className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 md:hidden">
        <p className="text-base font-bold text-gray-900">Sổ Tiêm Chủng</p>
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700"
        >
          {menuOpen ? 'Đóng' : 'Menu'}
        </button>
      </header>

      {/* Sidebar (drawer on mobile) */}
      <aside
        id="main-nav"
        className={`${menuOpen ? 'flex' : 'hidden'} w-full shrink-0 flex-col border-b border-gray-200 bg-white md:flex md:w-56 md:border-b-0 md:border-r`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 text-sm font-bold text-white">
            +
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">Sổ Tiêm Chủng</p>
            <p className="text-xs text-gray-500">{role ? ROLE_LABEL[role] : ''}</p>
          </div>
        </div>

        {/* Nav */}
        <nav aria-label="Điều hướng chính" className="flex-1 space-y-0.5 px-3 pb-4">
          {nav.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `block min-h-11 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  isActive
                    ? 'bg-primary-50 font-semibold text-primary-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="border-t border-gray-200 p-3">
          <button
            onClick={handleLogout}
            className="w-full rounded-lg px-3 py-2 text-left text-sm text-gray-500 hover:bg-gray-100"
          >
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="min-w-0 flex-1 overflow-auto p-4 md:p-8">
        <div className="mx-auto w-full max-w-5xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
