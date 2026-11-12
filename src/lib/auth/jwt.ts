export interface JwtClaims {
  /** Phone number (the BE puts it in `sub`, see C14). */
  sub?: string
  role?: string
  /** Expiry, seconds since epoch. */
  exp?: number
  iat?: number
}

/** Read-only decode for display (no signature check — the BE does that). Returns null when malformed. */
export function decodeJwt(token: string | null): JwtClaims | null {
  if (!token) return null
  try {
    const part = token.split('.')[1]
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(
      atob(b64).split('').map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''),
    )
    return JSON.parse(json) as JwtClaims
  } catch {
    return null
  }
}
