import { Link, Outlet } from 'react-router-dom'
import { Headset, Mail, MapPin, Phone } from 'lucide-react'
import { SITE_INFO } from '@/lib/siteInfo'
import PublicHeader from './PublicHeader'

/** Public pages (no sign-in): home, vaccine catalogue, facilities. Citizen-facing, mobile-first (DESIGN.md §7). */

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <PublicHeader />

      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>

      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto grid w-full max-w-[70rem] gap-8 px-4 py-10 md:grid-cols-2 md:px-8 lg:grid-cols-4">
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
            </ul>
          </div>
          <address className="not-italic">
            <p className="text-base font-semibold text-gray-900">{SITE_INFO.name}</p>
            <ul className="mt-2 space-y-1 text-base text-gray-700">
              <li className="flex gap-2 py-1.5">
                <MapPin size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-gray-500" aria-hidden="true" />
                <span><span className="sr-only">Địa chỉ: </span>{SITE_INFO.address}</span>
              </li>
              <li>
                <a href={`tel:${SITE_INFO.hotline.tel}`} className="inline-flex min-h-11 items-center gap-2 hover:underline">
                  <Headset size={20} strokeWidth={1.75} className="shrink-0 text-gray-500" aria-hidden="true" />
                  <span>Hotline: <span className="whitespace-nowrap font-semibold tabular-nums">{SITE_INFO.hotline.display}</span></span>
                </a>
              </li>
              <li>
                <a href={`tel:${SITE_INFO.phone.tel}`} className="inline-flex min-h-11 items-center gap-2 hover:underline">
                  <Phone size={20} strokeWidth={1.75} className="shrink-0 text-gray-500" aria-hidden="true" />
                  <span>Điện thoại: <span className="whitespace-nowrap tabular-nums">{SITE_INFO.phone.display}</span></span>
                </a>
              </li>
              <li>
                <a href={`mailto:${SITE_INFO.email}`} className="inline-flex min-h-11 items-center gap-2 break-all hover:underline">
                  <Mail size={20} strokeWidth={1.75} className="shrink-0 text-gray-500" aria-hidden="true" />
                  {SITE_INFO.email}
                </a>
              </li>
            </ul>
          </address>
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
