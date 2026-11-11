import { Check } from 'lucide-react'

const STEPS = ['Xác minh', 'Chọn lô', 'Ghi nhận']

/**
 * Progress indicator for the 3-step recording flow. Each step is named in words and the
 * current / finished state is spelled out for screen readers, never colour alone.
 */
export default function FlowSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <nav aria-label="Các bước ghi nhận tiêm">
      <p className="text-base font-semibold text-primary-600">
        Bước {current}/3
      </p>
      <ol className="mt-2 grid grid-cols-3 gap-2">
        {STEPS.map((label, i) => {
          const n = i + 1
          const done = n < current
          const active = n === current
          return (
            <li key={label} aria-current={active ? 'step' : undefined} className="min-w-0">
              <span
                aria-hidden="true"
                className={`block h-1.5 rounded-full ${done || active ? 'bg-primary-600' : 'bg-gray-200'}`}
              />
              <span
                className={`mt-1.5 flex items-start gap-1 text-sm ${active ? 'font-semibold text-gray-900' : 'text-gray-500'}`}
              >
                {done && <Check size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />}
                <span>
                  {label}
                  <span className="sr-only">{done ? ' (đã xong)' : active ? ' (bước hiện tại)' : ''}</span>
                </span>
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
