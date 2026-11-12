/**
 * Returns `next` only if it is a same-site path ("/citizen/book?vaccineId=1"), so a crafted
 * `?next=https://evil.example` or `?next=//evil.example` cannot send the user off-site after login.
 */
export function safeNext(next: string | null | undefined): string | null {
  if (!next) return null
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return null
  return next
}

/** "/login?next=..." for the current location (pathname + search). */
export function loginUrlWithNext(pathname: string, search = ''): string {
  return `/login?next=${encodeURIComponent(pathname + search)}`
}
