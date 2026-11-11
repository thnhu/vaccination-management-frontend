import type { ReactNode } from 'react'

/** Decorative illustration (original artwork): shield + syringe on a blue panel. */
function VaccineIllustration() {
  return (
    <svg
      viewBox="0 0 520 440"
      className="h-auto w-full max-w-lg"
      aria-hidden="true"
      focusable="false"
    >
      {/* soft background discs */}
      <circle cx="260" cy="220" r="200" fill="#1559B7" />
      <circle cx="260" cy="220" r="150" fill="#2569C4" />

      {/* floating plus marks */}
      <g fill="#A6C8F0">
        <rect x="68" y="92" width="10" height="34" rx="5" />
        <rect x="56" y="104" width="34" height="10" rx="5" />
        <rect x="438" y="300" width="8" height="26" rx="4" />
        <rect x="429" y="309" width="26" height="8" rx="4" />
        <rect x="408" y="70" width="8" height="26" rx="4" />
        <rect x="399" y="79" width="26" height="8" rx="4" />
      </g>
      <circle cx="104" cy="330" r="9" fill="#74A6E4" />
      <circle cx="450" cy="190" r="6" fill="#74A6E4" />

      {/* shield */}
      <path
        d="M260 92 L346 124 V210 C346 268 308 306 260 326 C212 306 174 268 174 210 V124 Z"
        fill="#FFFFFF"
      />
      <path
        d="M260 112 L330 138 V210 C330 258 300 289 260 306 C220 289 190 258 190 210 V138 Z"
        fill="#E8F1FC"
      />
      <path
        d="M226 208 L252 234 L298 180"
        fill="none"
        stroke="#1559B7"
        strokeWidth="18"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* syringe, tilted */}
      <g transform="rotate(-38 330 300)">
        {/* plunger */}
        <rect x="190" y="292" width="54" height="16" rx="8" fill="#A6C8F0" />
        <rect x="178" y="280" width="12" height="40" rx="6" fill="#D0E3F8" />
        {/* barrel */}
        <rect x="240" y="276" width="190" height="48" rx="10" fill="#FFFFFF" />
        <rect x="252" y="288" width="120" height="24" rx="6" fill="#D0E3F8" />
        <g stroke="#1559B7" strokeWidth="3" strokeLinecap="round">
          <line x1="386" y1="284" x2="386" y2="296" />
          <line x1="402" y1="284" x2="402" y2="296" />
          <line x1="418" y1="284" x2="418" y2="296" />
        </g>
        {/* flange + needle */}
        <rect x="228" y="266" width="14" height="68" rx="7" fill="#FFFFFF" />
        <rect x="430" y="292" width="30" height="16" rx="4" fill="#A6C8F0" />
        <rect x="460" y="298" width="64" height="4" rx="2" fill="#FFFFFF" />
      </g>

      {/* drop */}
      <path
        d="M118 236 C118 236 100 260 100 274 A18 18 0 0 0 136 274 C136 260 118 236 118 236 Z"
        fill="#FFFFFF"
        opacity="0.9"
      />
    </svg>
  )
}

/**
 * Split-screen layout for login / register.
 * Desktop (lg+): illustration on the left, form card on the right.
 * Mobile: form card only.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.15fr_1fr]">
      <aside className="hidden h-screen flex-col items-center justify-center gap-10 self-start bg-primary-700 px-12 py-12 text-white lg:sticky lg:top-0 lg:flex">
        <VaccineIllustration />
        <div className="max-w-md text-center">
          <p className="text-3xl font-bold leading-tight text-balance">
            Sổ tiêm chủng điện tử của cả gia đình
          </p>
          <p className="mt-3 text-base text-primary-100">
            Xem lịch tiêm, đặt lịch hẹn và theo dõi từng mũi tiêm ở một nơi.
          </p>
        </div>
      </aside>

      <div className="flex items-start justify-center bg-gray-50 px-4 py-6 sm:items-center sm:py-10 lg:px-12">
        <main className="flex w-full max-w-sm flex-col rounded-xl border border-gray-200 bg-white px-6 py-10 sm:px-10">
          {children}
        </main>
      </div>
    </div>
  )
}
