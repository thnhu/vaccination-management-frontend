import { useRef } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { ShieldPlus } from 'lucide-react'
import { useAuth } from '@/lib/auth/useAuth'

/** Public pages (no sign-in): home, vaccine catalogue, facilities. Citizen-facing, mobile-first (DESIGN.md §7). */

const NAV = [
  { to: '/vaccines',   label: 'Vắc xin' },
  { to: '/facilities', label: 'Cơ sở tiêm chủng' },
]

const primaryBtn =
  'inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-lg bg-primary-600 px-4 text-base font-semibold text-white hover:bg-primary-700'
const secondaryBtn =
  'inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-lg border border-gray-400 bg-white px-4 text-base font-semibold text-gray-700 hover:bg-gray-100'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-11 items-center rounded-lg px-3 text-base ${
    isActive ? 'bg-primary-50 font-semibold text-primary-700' : 'text-gray-700 hover:bg-gray-100'
  }`

export default function PublicLayout() {
  const { isAuthenticated, role } = useAuth()
  const isCitizen = isAuthenticated && role === 'CITIZEN'
  const mainRef = useRef<HTMLElement>(null)

  const navLinks = NAV.map((item) => (
    <li key={item.to}>
      <NavLink to={item.to} className={navLinkClass}>{item.label}</NavLink>
    </li>
  ))

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          mainRef.current?.focus()
          mainRef.current?.scrollIntoView()
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:font-semibold focus:text-primary-700 focus:shadow-overlay"
      >
        Bỏ qua điều hướng
      </a>

      <header className="sticky top-0 z-20 border-b border-gray-200 bg-white">
        <div className="mx-auto flex w-full max-w-[70rem] items-center justify-between gap-4 px-4 py-2.5 md:px-8">
          <Link to="/" className="flex min-h-11 items-center gap-3 rounded-lg" aria-label="Sổ Tiêm Chủng – Trang chủ">
            <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-600 text-white">
              <ShieldPlus size={22} strokeWidth={1.75} />
            </span>
            <span className="whitespace-nowrap text-base font-bold text-gray-900">Sổ Tiêm Chủng</span>
          </Link>

          <nav aria-label="Điều hướng chính" className="hidden flex-1 md:block">
            <ul className="flex items-center gap-1">{navLinks}</ul>
          </nav>

          <div className="flex items-center gap-2">
            {isCitizen ? (
              <Link to="/citizen" className={primaryBtn}>Sổ tiêm của tôi</Link>
            ) : (
              <>
                <Link to="/login" className={secondaryBtn}>Đăng nhập</Link>
                {/* Wrapped so `hidden` is not fighting the button's own inline-flex. Mobile has the CTA in the hero. */}
                <span className="hidden sm:block">
                  <Link to="/citizen/vaccines" className={primaryBtn}>Đặt lịch tiêm</Link>
                </span>
              </>
            )}
          </div>
        </div>

        {/* Narrow screens: the two section links sit on their own row, no drawer needed. */}
        <nav aria-label="Điều hướng chính (di động)" className="border-t border-gray-100 px-2 md:hidden">
          <ul className="flex items-center gap-1">{navLinks}</ul>
        </nav>
      </header>

      <main id="main" ref={mainRef} tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>

      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto grid w-full max-w-[70rem] gap-8 px-4 py-10 md:grid-cols-3 md:px-8">
          <div>
            <p className="text-base font-bold text-gray-900">Sổ Tiêm Chủng</p>
            <p className="mt-2 max-w-sm text-base text-gray-500">
              Tra cứu vắc xin, tìm cơ sở tiêm chủng, đặt lịch và lưu lại từng mũi tiêm của bạn.
            </p>
          </div>
          <nav aria-label="Liên kết cuối trang">
            <p className="text-base font-semibold text-gray-900">Tra cứu</p>
            <ul className="mt-2">
              <li><Link to="/vaccines" className="inline-flex min-h-11 items-center text-base text-gray-700 hover:underline">Danh mục vắc xin</Link></li>
              <li><Link to="/facilities" className="inline-flex min-h-11 items-center text-base text-gray-700 hover:underline">Cơ sở tiêm chủng</Link></li>
              <li><Link to="/citizen/vaccines" className="inline-flex min-h-11 items-center text-base text-gray-700 hover:underline">Đặt lịch tiêm</Link></li>
            </ul>
          </nav>
          <div>
            <p className="text-base font-semibold text-gray-900">Tài khoản</p>
            <ul className="mt-2">
              <li><Link to="/login" className="inline-flex min-h-11 items-center text-base text-gray-700 hover:underline">Đăng nhập</Link></li>
              <li><Link to="/register" className="inline-flex min-h-11 items-center text-base text-gray-700 hover:underline">Tạo tài khoản</Link></li>
              <li><Link to="/internal/login" className="inline-flex min-h-11 items-center text-base text-gray-700 hover:underline">Cổng nội bộ cho nhân viên y tế</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-gray-200">
          <p className="mx-auto w-full max-w-[70rem] px-4 py-4 text-sm text-gray-500 md:px-8">
            Thông tin vắc xin trên trang chỉ để tham khảo. Nhân viên y tế sẽ khám sàng lọc và tư vấn trước mỗi mũi tiêm.
          </p>
        </div>
      </footer>
    </div>
  )
}
