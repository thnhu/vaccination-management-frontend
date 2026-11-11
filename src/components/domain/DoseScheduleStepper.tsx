import { CheckCircle2, Lock, Minus, type LucideIcon } from 'lucide-react'
import type { DoseSchedule } from '@/lib/types/vaccine'
import { formatDateVN } from '@/lib/utils/dateUtils'

interface CompletedDose {
  doseNumber: number
  administeredAt: string
}

interface Props {
  schedules: DoseSchedule[]
  completedDoses: CompletedDose[]
  earliestDate?: string | null
}

// Parse yyyy-mm-dd as a LOCAL date (new Date('yyyy-mm-dd') is UTC and can be off by a day).
function startOfLocalDay(dateStr: string): number {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d).getTime()
}

function daysUntil(dateStr: string): number {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  return Math.max(0, Math.round((startOfLocalDay(dateStr) - today) / 86_400_000))
}

function isLocked(earliestDate: string | null | undefined): boolean {
  if (!earliestDate) return false
  return daysUntil(earliestDate) > 0
}

export default function DoseScheduleStepper({
  schedules,
  completedDoses,
  earliestDate,
}: Props) {
  const completedMap = Object.fromEntries(completedDoses.map((d) => [d.doseNumber, d.administeredAt]))
  const lastCompleted = completedDoses.length
  const totalDoses = schedules.length
  const seriesCompleted = lastCompleted >= totalDoses
  const locked = !seriesCompleted && isLocked(earliestDate)

  return (
    <section aria-labelledby="dose-plan" className="rounded-xl border border-gray-200 bg-white p-4 lg:p-6">
      <h2 id="dose-plan" className="text-lg font-semibold text-gray-900">Phác đồ tiêm</h2>

      {/* One row per dose: icon + text + colour, never colour alone. Works at any width. */}
      <ol className="mt-4 space-y-3">
        {schedules.map((s, idx) => {
          const done = s.doseNumber <= lastCompleted
          const isNext = s.doseNumber === lastCompleted + 1
          const date = completedMap[s.doseNumber]

          let Icon: LucideIcon | null = null
          let circle = 'border-gray-300 bg-white text-gray-500'
          let title = `Mũi ${s.doseNumber}`
          let note = ''
          let note2 = ''
          let noteClass = 'text-gray-500'
          if (done) {
            Icon = CheckCircle2
            circle = 'border-success-line bg-success-soft text-success'
            note = `Đã tiêm${date ? ` ngày ${formatDateVN(date)}` : ''}`
            noteClass = 'text-success'
          } else if (isNext && locked) {
            Icon = Lock
            title = `Mũi ${s.doseNumber} — mũi kế tiếp`
            circle = 'border-warning-line bg-warning-soft text-warning'
            note = `Còn ${earliestDate ? daysUntil(earliestDate) : '?'} ngày nữa mới đủ điều kiện`
            noteClass = 'text-warning'
          } else if (isNext) {
            circle = 'border-primary-600 bg-primary-50 text-primary-600'
            title = `Mũi ${s.doseNumber} — mũi kế tiếp`
            note = `Đủ điều kiện ${earliestDate ? `từ ${formatDateVN(earliestDate)}` : 'ngay'}`
            noteClass = 'text-primary-600'
          } else {
            Icon = Minus
            note = 'Chưa đến lượt'
          }
          if (idx > 0 && s.daysAfterPrevious) {
            note2 = `Cách mũi ${s.doseNumber - 1} ít nhất ${s.daysAfterPrevious} ngày`
          }

          return (
            <li key={s.doseNumber} className="flex items-start gap-3" aria-current={isNext ? 'step' : undefined}>
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 text-base font-semibold ${circle}`}>
                {Icon ? <Icon size={22} strokeWidth={1.75} aria-hidden="true" /> : s.doseNumber}
              </span>
              <div className="min-w-0 pt-0.5">
                <p className="text-base font-semibold text-gray-900">{title}</p>
                <p className={`text-sm ${noteClass}`}>{note}</p>
                {note2 && <p className="text-sm text-gray-500">{note2}</p>}
              </div>
            </li>
          )
        })}
      </ol>

      {seriesCompleted && (
        <p className="mt-4 flex items-center gap-2 text-base font-medium text-success">
          <CheckCircle2 size={20} strokeWidth={1.75} aria-hidden="true" />
          Đã hoàn thành toàn bộ phác đồ
        </p>
      )}
    </section>
  )
}
