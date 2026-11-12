/** Lower-case and strip Vietnamese diacritics, so "viem gan" matches "Viêm gan B" and "dai" matches "Dại". */
export function foldVi(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
}

/** True if every word of `query` appears in at least one of `fields` (diacritics and case ignored). */
export function matchesQuery(query: string, fields: string[]): boolean {
  const words = foldVi(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const haystack = fields.map(foldVi).join(' ')
  return words.every((w) => haystack.includes(w))
}
