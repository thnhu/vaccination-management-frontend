const VND = new Intl.NumberFormat('vi-VN')

/** 1750000 → "1.750.000 đ". */
export function formatVnd(amount: number): string {
  return `${VND.format(amount)} đ`
}

/** Same min/max → one price; otherwise "145.000 – 155.000 đ". Null when there is no price. */
export function formatPriceRange(min?: number | null, max?: number | null): string | null {
  if (min == null && max == null) return null
  const lo = min ?? max!
  const hi = max ?? min!
  return lo === hi ? formatVnd(lo) : `${VND.format(lo)} – ${formatVnd(hi)}`
}

/** 0 → "sơ sinh", 2 → "2 tháng tuổi", 144 → "12 tuổi", 18 → "18 tháng tuổi". */
export function formatAgeMonths(months: number): string {
  if (months === 0) return 'sơ sinh'
  if (months < 24) return `${months} tháng tuổi`
  return `${Math.floor(months / 12)} tuổi`
}

/**
 * Eligible age range in words. Max is inclusive in months (611 = up to 50 years 11 months),
 * so it is shown as whole years ("đến 50 tuổi").
 */
export function formatAgeRange(min?: number | null, max?: number | null): string | null {
  if (min == null && max == null) return null
  if (max == null) return min === 0 ? 'Mọi lứa tuổi, từ sơ sinh' : `Từ ${formatAgeMonths(min!)} trở lên`
  const upper = max < 24 ? `${max} tháng tuổi` : `${Math.floor(max / 12)} tuổi`
  return min == null ? `Đến ${upper}` : `Từ ${formatAgeMonths(min)} đến ${upper}`
}
