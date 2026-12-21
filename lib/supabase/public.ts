import { createClient } from '@supabase/supabase-js'

/**
 * Client without a session, for data anyone may read (active treatments,
 * promotions). It does not touch cookies, so the pages that use it can be
 * cached instead of rendered on every visit.
 */
export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  )
}
