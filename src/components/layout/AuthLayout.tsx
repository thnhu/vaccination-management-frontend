import type { ReactNode } from 'react'
import { CheckCircle2, ShieldPlus } from 'lucide-react'
import PublicHeader from './PublicHeader'

/** Facebook-login style brand column for the sign-up page: logo, name, one line, what you get. */
function BrandIntro() {
  const benefits = [
    'Đặt lịch tiêm tại cơ sở thuận tiện cho bạn.',
    'Xem lại từng mũi đã tiêm: ngày, số lô, nơi tiêm.',
    'Biết ngày sớm nhất có thể tiêm mũi tiếp theo.',
  ]
  return (
    <div>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-600 text-white">
          <ShieldPlus size={32} strokeWidth={1.75} />
        </span>
        <p className="text-4xl font-bold text-primary-600">Sổ Tiêm Chủng</p>
      </div>
      <p className="mt-6 max-w-md text-2xl leading-snug text-balance text-gray-900">
        Sổ tiêm chủng điện tử giúp bạn theo dõi từng mũi tiêm của cả gia đình.
      </p>
      <ul className="mt-6 space-y-3">
        {benefits.map((b) => (
          <li key={b} className="flex gap-3 text-base text-gray-700">
            <CheckCircle2 size={22} strokeWidth={1.75} className="mt-0.5 shrink-0 text-primary-600" aria-hidden="true" />
            {b}
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Citizen login / register, under the site header so a visitor can still navigate away.
 * - `split` (login): brand column (logo, one line, benefits) on the left and the form card on the right, both in
 *   ONE centred block that scrolls with the page (nothing sticky). Mobile: form card only.
 * - `form` (register): just the form card, centred, at a balanced desktop width (not stretched to the page).
 */
export default function AuthLayout({
  children,
  variant = 'split',
}: {
  children: ReactNode
  variant?: 'split' | 'form'
}) {
  if (variant === 'form') {
    return (
      <div className="flex min-h-screen flex-col bg-gray-50">
        <PublicHeader />
        <div className="flex flex-1 items-start justify-center px-4 py-6 sm:py-10 lg:py-12">
          <main
            id="main"
            tabIndex={-1}
            className="flex w-full max-w-sm flex-col rounded-xl border border-gray-200 bg-white px-6 py-10 focus:outline-none sm:max-w-2xl sm:px-10 lg:px-12"
          >
            {children}
          </main>
        </div>
      </div>
    )
  }
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <PublicHeader />
      <div className="flex flex-1 items-start justify-center px-4 py-6 sm:py-10 lg:py-12">
        <div className="grid w-full max-w-[60rem] gap-12 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
          <aside className="hidden lg:block lg:pt-16">
            <BrandIntro />
          </aside>

          <main
            id="main"
            tabIndex={-1}
            className="mx-auto flex w-full max-w-sm flex-col rounded-xl border border-gray-200 bg-white px-6 py-10 focus:outline-none sm:px-10 lg:max-w-none"
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}
