import type { DoseSchedule } from '../types/vaccine'

/** 21 → "21 ngày", 180 → "6 tháng" (package inserts state short gaps in days, long ones in months). */
export function formatInterval(days: number): string {
  if (days >= 30 && days % 30 === 0) return `${days / 30} tháng`
  return `${days} ngày`
}

export interface DoseStep {
  doseNumber: number
  /** Minimum days after the previous dose (null for the first dose). */
  gap: number | null
  /** Earliest day counted from dose 1 (0 for dose 1), i.e. the sum of the gaps so far. */
  fromFirst: number
}

/** Dose-by-dose timeline: Engerix-B 0/30/150 → day 0, day 30, day 180. */
export function scheduleTimeline(schedules: DoseSchedule[]): DoseStep[] {
  let total = 0
  return [...schedules]
    .sort((a, b) => a.doseNumber - b.doseNumber)
    .map((s) => {
      const gap = s.doseNumber > 1 ? s.daysAfterPrevious ?? 0 : null
      total += gap ?? 0
      return { doseNumber: s.doseNumber, gap, fromFirst: total }
    })
}

/** One line per dose after the first: "Mũi 2 cách mũi 1: 21 ngày". */
export function describeSchedule(schedules: DoseSchedule[]): string[] {
  return [...schedules]
    .sort((a, b) => a.doseNumber - b.doseNumber)
    .filter((s) => s.doseNumber > 1 && s.daysAfterPrevious != null)
    .map((s) => `Mũi ${s.doseNumber} cách mũi ${s.doseNumber - 1}: ${formatInterval(s.daysAfterPrevious as number)}`)
}
