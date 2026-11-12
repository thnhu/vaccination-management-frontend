import { formatDateVN } from './dateUtils'

export const GENDER_LABEL = { MALE: 'Nam', FEMALE: 'Nữ', OTHER: 'Khác' } as const

/** Whole years between a yyyy-mm-dd date of birth and today. */
export function ageFromDob(dob: string, now = new Date()): number {
  const [y, m, d] = dob.slice(0, 10).split('-').map(Number)
  let age = now.getFullYear() - y
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age -= 1
  return age
}

/** "12/03/1990 (36 tuổi)" — the two identifiers a nurse reads back to the patient are name + date of birth. */
export function dobWithAge(dob: string): string {
  return `${formatDateVN(dob)} (${ageFromDob(dob)} tuổi)`
}
