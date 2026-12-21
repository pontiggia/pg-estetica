import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { DEFAULT_AFTER_LOGIN, safeNextPath } from '@/lib/auth-redirect';

// Pages that need a signed-in patient
const PATIENT_ONLY = ['/reservar', '/mis-turnos'];

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const { pathname, searchParams } = request.nextUrl;

  // Helper: create a redirect that preserves the refreshed session cookies.
  // Without this the browser and server go out of sync and the user gets
  // logged out on the very next request.
  function redirectTo(path: string, params?: Record<string, string>) {
    const url = request.nextUrl.clone();
    const [targetPath, targetQuery = ''] = path.split('?');
    url.pathname = targetPath;
    url.search = targetQuery ? `?${targetQuery}` : '';
    for (const [key, value] of Object.entries(params ?? {})) {
      url.searchParams.set(key, value);
    }
    const redirectResponse = NextResponse.redirect(url);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
    });
    return redirectResponse;
  }

  // A sign-in that comes back to any page other than the callback (Supabase
  // falls back to its "Site URL" when the callback URL is not in its allow
  // list) still has to be completed on the server, or the patient lands on the
  // page looking signed out.
  const code = searchParams.get('code');
  if (code && !pathname.startsWith('/auth/') && !pathname.startsWith('/api/')) {
    return redirectTo('/auth/callback', { code });
  }

  // Do not run code between createServerClient and
  // supabase.auth.getUser(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Protect /admin routes - require auth + admin role
  if (pathname.startsWith('/admin')) {
    if (!user) {
      return redirectTo('/auth/admin');
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') {
      return redirectTo('/');
    }
  }

  // Patient pages: sign in first, then come back to the page that was asked for
  if (!user && PATIENT_ONLY.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return redirectTo('/auth/login', {
      next: `${pathname}${request.nextUrl.search}`,
    });
  }

  // Already signed in: skip the login page and go where the patient was going
  if (pathname.startsWith('/auth/login') && user) {
    return redirectTo(safeNextPath(searchParams.get('next'), DEFAULT_AFTER_LOGIN));
  }

  // If logged in admin visits /auth/admin, redirect to admin
  if (pathname.startsWith('/auth/admin') && user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role === 'admin') {
      return redirectTo('/admin');
    }
  }

  return supabaseResponse;
}
