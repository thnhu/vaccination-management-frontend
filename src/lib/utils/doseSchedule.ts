import type { DoseSchedule } from '../types/vaccine'

/** 21 → "21 ngày", 180 → "6 tháng" (package inserts state short gaps in days, long ones in months). */
export function formatInterval(days: number): string {
  if (days >= 30 && days % 30 === 0) return `${days / 30} tháng`
  return `${days} ngày`
}

/** One line per dose after the first: "Mũi 2 cách mũi 1: 21 ngày". */
export function describeSchedule(schedules: DoseSchedule[]): string[] {
  return [...schedules]
    .sort((a, b) => a.doseNumber - b.doseNumber)
    .filter((s) => s.doseNumber > 1 && s.daysAfterPrevious != null)
    .map((s) => `Mũi ${s.doseNumber} cách mũi ${s.doseNumber - 1}: ${formatInterval(s.daysAfterPrevious as number)}`)
}
