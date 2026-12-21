import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { NEXT_COOKIE, safeNextPath } from '@/lib/auth-redirect';

// Handle the OAuth callback from Supabase (Google sign-in)
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');

  // The page the patient wanted before signing in: an explicit ?next= wins,
  // then the cookie the login page left, then the booking page.
  const next = safeNextPath(
    searchParams.get('next') ?? request.cookies.get(NEXT_COOKIE)?.value,
  );

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const response = NextResponse.redirect(`${origin}${next}`);
      response.cookies.delete(NEXT_COOKIE);
      return response;
    }
    console.error('[Auth] Code exchange failed:', error.message);

    // The code may already have been used (double load, back button). If the
    // session exists anyway, carry on instead of showing an error.
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const response = NextResponse.redirect(`${origin}${next}`);
      response.cookies.delete(NEXT_COOKIE);
      return response;
    }
  }

  const loginUrl = new URL('/auth/login', origin);
  loginUrl.searchParams.set('error', 'auth_failed');
  loginUrl.searchParams.set('next', next);
  return NextResponse.redirect(loginUrl);
}
