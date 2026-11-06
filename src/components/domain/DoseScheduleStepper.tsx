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
  vaccineName?: string
  diseaseName?: string
}

function daysUntil(dateStr: string): number {
  const diff = new Date(dateStr).getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / 86_400_000))
}

function isLocked(earliestDate: string | null | undefined): boolean {
  if (!earliestDate) return false
  return new Date(earliestDate) > new Date()
}

export default function DoseScheduleStepper({
  schedules,
  completedDoses,
  earliestDate,
  vaccineName,
  diseaseName,
}: Props) {
  const completedMap = Object.fromEntries(completedDoses.map((d) => [d.doseNumber, d.administeredAt]))
  const lastCompleted = completedDoses.length
  const totalDoses = schedules.length
  const seriesCompleted = lastCompleted >= totalDoses
  const locked = !seriesCompleted && isLocked(earliestDate)

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6">
      {/* Header */}
      {(vaccineName || diseaseName) && (
        <div className="mb-5 flex items-center justify-between">
          <p className="text-xs font-medium uppercase tracking-widest text-gray-400">
            Đã tiêm · Mũi kế · Tương lai · Khoảng cách không đều
          </p>
          {(vaccineName || diseaseName) && (
            <p className="text-sm font-medium text-gray-600">
              {[vaccineName, diseaseName].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
      )}

      {/* Stepper row */}
      <div className="flex items-start">
        {schedules.map((s, idx) => {
          const done = s.doseNumber <= lastCompleted
          const isNext = s.doseNumber === lastCompleted + 1
          const date = completedMap[s.doseNumber]
          const isFirst = idx === 0

          return (
            <div key={s.doseNumber} className="flex flex-1 items-start">
              {/* Connector line (before this step, except first) */}
              {!isFirst && (
                <div className="relative mt-7 flex flex-1 flex-col items-center">
                  {/* Line */}
                  <div
                    className={`h-0.5 w-full ${
                      done
                        ? 'bg-green-600'
                        : isNext && !locked
                        ? 'bg-blue-500'
                        : 'border-t-2 border-dashed border-gray-300 bg-transparent'
                    }`}
                  />
                  {/* Days label */}
                  {s.daysAfterPrevious && (
                    <span className="mt-1 text-xs text-gray-400">
                      — {s.daysAfterPrevious} ngày —
                    </span>
                  )}
                </div>
              )}

              {/* Dose node */}
              <div className="flex flex-col items-center">
                {/* Circle */}
                {done ? (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-green-600 text-white text-xl font-bold shadow-sm">
                    ✓
                  </div>
                ) : isNext && locked ? (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-amber-400 bg-white text-amber-500">
                    🔒
                  </div>
                ) : isNext ? (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-blue-500 bg-white text-lg font-bold text-blue-600 ring-4 ring-blue-100">
                    {s.doseNumber}
                  </div>
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-gray-200 bg-white text-lg font-medium text-gray-400">
                    {s.doseNumber}
                  </div>
                )}

                {/* Label below circle */}
                <div className="mt-2 text-center">
                  {done ? (
                    <>
                      <p className="text-sm font-semibold text-gray-800">Mũi {s.doseNumber}</p>
                      <p className="text-xs text-gray-400">đã tiêm {date ? formatDateVN(date) : ''}</p>
                    </>
                  ) : isNext && locked ? (
                    <>
                      <p className="text-sm font-semibold text-amber-500">Mũi {s.doseNumber}</p>
                      <p className="text-xs text-amber-400">
                        còn {earliestDate ? daysUntil(earliestDate) : '?'} ngày nữa
                      </p>
                    </>
                  ) : isNext ? (
                    <>
                      <p className="text-sm font-semibold text-blue-600">Mũi kế</p>
                      <p className="text-xs text-blue-500">
                        đủ điều kiện {earliestDate ? formatDateVN(earliestDate) : 'ngay'}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-medium text-gray-400">Mũi {s.doseNumber}</p>
                    </>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Series completed banner */}
      {seriesCompleted && (
        <p className="mt-5 text-sm font-medium text-green-600">
          ✓ Đã hoàn thành toàn bộ phác đồ
        </p>
      )}
    </div>
  )
}
