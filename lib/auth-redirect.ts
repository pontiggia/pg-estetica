// Where a patient lands after signing in when nothing else was requested.
export const DEFAULT_AFTER_LOGIN = '/reservar'

// Cookie that remembers the page the patient wanted before signing in. The
// OAuth round trip (app -> Google -> Supabase -> app) can drop query params, so
// the destination travels in a cookie instead of in the redirect URL.
export const NEXT_COOKIE = 'pg_next'
export const NEXT_COOKIE_MAX_AGE = 10 * 60

/**
 * Returns `next` only when it is a path inside this site. Anything else
 * ("https://evil.com", "//evil.com", "/\evil.com") falls back to the default,
 * so the login flow can never be used to send someone to another site.
 */
export function safeNextPath(
  next: string | null | undefined,
  fallback: string = DEFAULT_AFTER_LOGIN,
): string {
  if (!next) return fallback
  if (!next.startsWith('/')) return fallback
  if (next.startsWith('//') || next.startsWith('/\\')) return fallback
  if (/[\u0000-\u001f]/.test(next)) return fallback
  // Never bounce back into the auth pages themselves
  if (next.startsWith('/auth/')) return fallback
  return next
}
