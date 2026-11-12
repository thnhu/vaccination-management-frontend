import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  CalendarCheck,
  CalendarPlus,
  ClipboardList,
  Ellipsis,
  FilePenLine,
  House,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MessageCircle,
  PackagePlus,
  PackageSearch,
  Pill,
  CircleUserRound,
  Gauge,
  ShieldPlus,
  Syringe,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/lib/auth/useAuth'
import { logout } from '@/lib/api/auth'

interface NavItem {
  to: string
  label: string
  Icon: LucideIcon
  end?: boolean
  /** Shorter label for the mobile bottom bar. */
  shortLabel?: string
  /** Extra path prefixes that also mark this item as current (e.g. booking is part of "Đặt lịch"). */
  alsoActiveFor?: string[]
}

const NAV_CITIZEN: NavItem[] = [
  { to: '/citizen',              label: 'Trang chủ',        Icon: House,         end: true },
  { to: '/citizen/vaccines',     label: 'Đặt lịch tiêm',    shortLabel: 'Đặt lịch', Icon: CalendarPlus,  alsoActiveFor: ['/citizen/book'] },
  { to: '/citizen/appointments', label: 'Lịch hẹn',         Icon: CalendarCheck },
  { to: '/citizen/history',      label: 'Sổ tiêm',          Icon: ClipboardList },
  { to: '/citizen/advisor',      label: 'Tư vấn AI',        Icon: MessageCircle },
  { to: '/citizen/profile',      label: 'Hồ sơ cá nhân',    Icon: UserRound },
]
// Mobile bottom bar shows the first 4; the rest live under "Thêm".
const CITIZEN_PRIMARY = 4

const NAV_STAFF: NavItem[] = [
  { to: '/staff/queue',      label: 'Danh sách hôm nay', Icon: ListChecks },
  { to: '/staff/record',     label: 'Ghi nhận tiêm',     Icon: Syringe },
  { to: '/staff/correction', label: 'Đính chính',        Icon: FilePenLine },
  { to: '/staff/account',    label: 'Tài khoản',         Icon: CircleUserRound },
]

const NAV_ADMIN: NavItem[] = [
  { to: '/admin',              label: 'Tổng quan',          Icon: LayoutDashboard, end: true },
  { to: '/admin/vaccines',     label: 'Danh mục vắc xin',   Icon: Pill },
  { to: '/admin/inventory',    label: 'Tồn kho',            Icon: PackageSearch },
  { to: '/admin/batch-intake', label: 'Nhập lô',            Icon: PackagePlus },
  { to: '/admin/capacity',     label: 'Công suất',          Icon: Gauge },
  { to: '/admin/account',      label: 'Tài khoản',          Icon: CircleUserRound },
]

const ROLE_LABEL: Record<string, string> = {
  CITIZEN: 'Công dân',
  MEDICAL_STAFF: 'Nhân viên y tế',
  FACILITY_ADMIN: 'Quản trị viên',
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

function useIsActive() {
  const { pathname } = useLocation()
  return (item: NavItem) =>
    (item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(item.to + '/')) ||
    (item.alsoActiveFor ?? []).some((p) => pathname === p || pathname.startsWith(p + '/'))
}

/**
 * Modal panel (drawer / bottom sheet): overlay, Esc and outside-click close, focus moves in,
 * Tab is kept inside, focus returns to the opener on close (DESIGN.md §7).
 */
function OverlayPanel({
  open,
  onClose,
  label,
  side,
  returnFocusTo,
  skipRestoreRef,
  children,
}: {
  open: boolean
  onClose: () => void
  label: string
  side: 'left' | 'bottom'
  returnFocusTo: React.RefObject<HTMLElement | null>
  /** Set when the panel closes because a link was followed: focus then goes to <main>, not the opener. */
  skipRestoreRef: React.RefObject<boolean>
  children: ReactNode
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  // Keep the latest onClose without re-running the focus effect on every parent render.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const opener = returnFocusTo.current
    panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus()

    // Lock background scroll while the panel is open.
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    // Panels only exist below md; close them if the viewport grows past it (rotation / resize).
    const desktop = window.matchMedia('(min-width: 768px)')
    const onResize = () => { if (desktop.matches) onCloseRef.current() }
    desktop.addEventListener('change', onResize)

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return
      const items = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      desktop.removeEventListener('change', onResize)
      document.body.style.overflow = prevOverflow
      if (skipRestoreRef.current) skipRestoreRef.current = false
      else opener?.focus()
    }
  }, [open, returnFocusTo, skipRestoreRef])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-40 md:hidden">
      <div className="absolute inset-0 bg-gray-900/40" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={
          side === 'left'
            ? 'absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-overlay'
            : 'absolute inset-x-0 bottom-0 flex max-h-[80vh] flex-col rounded-t-xl bg-white pb-[env(safe-area-inset-bottom)] shadow-overlay'
        }
      >
        {children}
      </div>
    </div>
  )
}

const linkBase = 'flex min-h-11 items-center gap-3 rounded-lg px-3 text-base transition-colors'
const linkClass = (active: boolean) =>
  `${linkBase} ${active ? 'bg-primary-50 font-semibold text-primary-700' : 'text-gray-700 hover:bg-gray-100'}`

export default function AppShell() {
  const { role, clearAuth } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isActive = useIsActive()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const menuBtnRef = useRef<HTMLButtonElement>(null)
  const moreBtnRef = useRef<HTMLButtonElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const followedLinkRef = useRef(false)
  const overlayOpen = drawerOpen || moreOpen

  const isCitizen = role === 'CITIZEN'
  const nav = isCitizen ? NAV_CITIZEN : role === 'MEDICAL_STAFF' ? NAV_STAFF : NAV_ADMIN
  const primary = isCitizen ? nav.slice(0, CITIZEN_PRIMARY) : nav
  const more = isCitizen ? nav.slice(CITIZEN_PRIMARY) : []
  const moreActive = more.some(isActive)

  // Staff/admin work on desktop with a mouse: scale the whole UI down (rem-based) for denser screens
  // (DESIGN.md §10). Citizens keep the 16px base. Restored on unmount/logout.
  useEffect(() => {
    if (isCitizen) return
    const root = document.documentElement
    root.style.fontSize = '87.5%'
    return () => { root.style.fontSize = '' }
  }, [isCitizen])

  // Close any open panel after navigating.
  useEffect(() => {
    setDrawerOpen(false)
    setMoreOpen(false)
  }, [pathname])

  async function handleLogout() {
    try { await logout() } catch { /* ignore */ }
    clearAuth()
    navigate(isCitizen ? '/login' : '/internal/login')
  }

  const roleLabel = role ? ROLE_LABEL[role] : ''

  const navList = (items: NavItem[]) => (
    <ul className="space-y-1">
      {items.map((item) => {
        const active = isActive(item)
        return (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                followedLinkRef.current = true
                setDrawerOpen(false)
                setMoreOpen(false)
                // Let the new page render, then move focus to the content (not back to the opener).
                setTimeout(() => mainRef.current?.focus(), 0)
              }}
              className={linkClass(active)}
            >
              <item.Icon size={20} strokeWidth={1.75} aria-hidden="true" />
              {item.label}
            </NavLink>
          </li>
        )
      })}
    </ul>
  )

  const logoutBtn = (
    <button type="button" onClick={handleLogout} className={`${linkBase} w-full text-left text-gray-700 hover:bg-gray-100`}>
      <LogOut size={20} strokeWidth={1.75} aria-hidden="true" />
      Đăng xuất
    </button>
  )

  const brand = (
    <div className="flex items-center gap-3">
      <div aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-600 text-white">
        <ShieldPlus size={22} strokeWidth={1.75} />
      </div>
      <div>
        <p className="text-base font-bold leading-tight text-gray-900">Sổ Tiêm Chủng</p>
        <p className="text-sm text-gray-500">{roleLabel}</p>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 md:flex-row">
      {/* Skip link: first Tab stop on every page (WCAG 2.4.1) */}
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

      {/* Desktop sidebar */}
      <aside inert={overlayOpen} className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-gray-200 bg-white md:flex">
        <div className="px-5 py-5">{brand}</div>
        <nav aria-label="Điều hướng chính" className="flex-1 overflow-y-auto px-3 pb-4">
          {navList(nav)}
        </nav>
        <div className="border-t border-gray-200 p-3">{logoutBtn}</div>
      </aside>

      {/* Mobile top bar */}
      <header inert={overlayOpen} className="sticky top-0 z-20 flex items-center justify-between border-b border-gray-200 bg-white px-4 py-2.5 md:hidden">
        {brand}
        {!isCitizen && (
          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-gray-400 bg-white px-4 text-base font-semibold text-gray-700"
          >
            <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
            Menu
          </button>
        )}
      </header>

      {/* Staff / admin drawer (mobile) */}
      {!isCitizen && (
        <OverlayPanel open={drawerOpen} onClose={() => setDrawerOpen(false)} label="Menu điều hướng" side="left" returnFocusTo={menuBtnRef} skipRestoreRef={followedLinkRef}>
          <div className="flex items-center justify-between px-4 py-3">
            {brand}
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Đóng menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100"
            >
              <X size={22} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
          <nav aria-label="Điều hướng (menu)" className="flex-1 overflow-y-auto px-3 pb-4">
            {navList(nav)}
          </nav>
          <div className="border-t border-gray-200 p-3">{logoutBtn}</div>
        </OverlayPanel>
      )}

      {/* Main */}
      <main
        id="main"
        inert={overlayOpen}
        ref={mainRef}
        tabIndex={-1}
        className={`min-w-0 flex-1 p-4 focus:outline-none md:p-8 ${isCitizen ? 'pb-28 md:pb-8' : ''}`}
      >
        <div className={`mx-auto w-full ${isCitizen ? "max-w-5xl" : "max-w-7xl"}`}>
          <Outlet />
        </div>
      </main>

      {/* Citizen bottom navigation (mobile): 4 main items + "Thêm" */}
      {isCitizen && (
        <>
          <nav
            aria-label="Điều hướng chính"
            inert={overlayOpen}
            className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
          >
            <ul className="grid grid-cols-5">
              {primary.map((item) => {
                const active = isActive(item)
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-14 flex-col items-center justify-center gap-0.5 border-t-4 px-1 py-1 text-sm ${
                        active ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-transparent text-gray-700'
                      }`}
                    >
                      <item.Icon size={24} strokeWidth={1.75} aria-hidden="true" />
                      <span className="max-w-full truncate">{item.shortLabel ?? item.label}</span>
                    </NavLink>
                  </li>
                )
              })}
              <li>
                <button
                  ref={moreBtnRef}
                  type="button"
                  onClick={() => setMoreOpen(true)}
                  aria-haspopup="dialog"
                  aria-expanded={moreOpen}
                  aria-label="Thêm mục khác"
                  aria-current={moreActive ? 'true' : undefined}
                  className={`flex min-h-14 w-full flex-col items-center justify-center gap-0.5 border-t-4 px-1 py-1 text-sm ${
                    moreActive ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-transparent text-gray-700'
                  }`}
                >
                  <Ellipsis size={24} strokeWidth={1.75} aria-hidden="true" />
                  Thêm
                </button>
              </li>
            </ul>
          </nav>

          <OverlayPanel open={moreOpen} onClose={() => setMoreOpen(false)} label="Thêm" side="bottom" returnFocusTo={moreBtnRef} skipRestoreRef={followedLinkRef}>
            <div className="flex items-center justify-between px-4 pt-3">
              <p className="text-lg font-semibold text-gray-900">Thêm</p>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Đóng"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100"
              >
                <X size={22} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-y-auto px-3 pb-3">
              <nav aria-label="Mục khác">{navList(more)}</nav>
              <div className="mt-2 border-t border-gray-200 pt-2">{logoutBtn}</div>
            </div>
          </OverlayPanel>
        </>
      )}
    </div>
  )
}
