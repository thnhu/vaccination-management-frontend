// Client-side validation. The BE answers DTO validation failures with 500/9999 (C11), so every form
// must reject bad input before sending. Each validator returns an error message, or '' when valid.

/** Today as YYYY-MM-DD in the user's LOCAL timezone (toISOString() would give the UTC date, a day behind in VN mornings). */
export function todayLocal(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const isPositiveInt = (v: string | number) => Number.isInteger(Number(v)) && Number(v) > 0 && String(v).trim() !== ''
export const isNonNegativeInt = (v: string | number) => Number.isInteger(Number(v)) && Number(v) >= 0 && String(v).trim() !== ''

export function validatePhone(phone: string): string {
  // BE rule (code 1005): 10–15 digits
  return /^\d{10,15}$/.test(phone.trim()) ? '' : 'Số điện thoại phải có 10–15 chữ số.'
}

export function validatePassword(password: string): string {
  // BE rule (code 1004): at least 8 characters
  return password.length >= 8 ? '' : 'Mật khẩu phải có ít nhất 8 ký tự.'
}

export function validateEmail(email: string): string {
  if (!email.trim()) return ''
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? '' : 'Email không hợp lệ.'
}

export function validateDateOfBirth(dob: string): string {
  if (!dob) return 'Vui lòng chọn ngày sinh.'
  if (dob >= todayLocal()) return 'Ngày sinh phải trước hôm nay.'
  if (dob < '1900-01-01') return 'Ngày sinh không hợp lệ.'
  return ''
}

export function validateIdCard(id: string): string {
  if (!id.trim()) return 'Vui lòng nhập số CCCD.'
  return /^\d{12}$/.test(id.trim()) ? '' : 'Số CCCD gồm đúng 12 chữ số.'
}

export function validateRequired(value: string, label: string): string {
  return value.trim() ? '' : `Vui lòng nhập ${label}.`
}

/** Date must be today or later (BE: @FutureOrPresent). */
export function validateNotPast(date: string, label: string): string {
  if (!date) return `Vui lòng chọn ${label}.`
  return date >= todayLocal() ? '' : `${label} không được ở quá khứ.`
}

/** First non-empty message wins; '' when everything is valid. */
export function firstError(...messages: string[]): string {
  return messages.find((m) => m) ?? ''
}
