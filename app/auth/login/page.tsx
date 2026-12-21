'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import {
  NEXT_COOKIE,
  NEXT_COOKIE_MAX_AGE,
  safeNextPath,
} from '@/lib/auth-redirect';
import { track } from '@/lib/analytics';
import { Button } from '@/components/ui/button';

// Google refuses to sign in inside the browsers embedded in these apps
const IN_APP_BROWSER = /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok/i;

function LoginContent() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inAppBrowser, setInAppBrowser] = useState(false);
  const searchParams = useSearchParams();
  const authError = searchParams.get('error');
  const next = safeNextPath(searchParams.get('next'));

  useEffect(() => {
    setInAppBrowser(IN_APP_BROWSER.test(navigator.userAgent));
  }, []);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);

    // Remember where to go after Google sends the patient back
    document.cookie = `${NEXT_COOKIE}=${encodeURIComponent(next)}; path=/; max-age=${NEXT_COOKIE_MAX_AGE}; samesite=lax`;
    track('login_start', { method: 'google' });

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-blue-pale px-4 py-10">
      <div className="w-full max-w-sm border border-border bg-card px-7 py-10 shadow-soft">
        <div className="flex flex-col items-center text-center">
          <Image
            src="/images/logo-paula-celeste.png"
            alt="Paula Guerendiain - Estética Integral"
            width={232}
            height={153}
            className="h-24 w-auto mix-blend-multiply"
            priority
          />
          <p className="eyebrow mt-6">Turnos online</p>
          <h1 className="mt-3 font-serif text-3xl leading-tight text-foreground">
            Ingresá para reservar
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Usamos tu cuenta de Google para guardar tus turnos.
          </p>
        </div>

        {(error || authError) && (
          <div
            role="alert"
            className="mt-6 border border-destructive/30 bg-destructive/10 px-4 py-3 text-center text-sm text-destructive"
          >
            {error || 'No pudimos iniciar sesión. Probá de nuevo.'}
          </div>
        )}

        {inAppBrowser && (
          <div className="mt-6 border border-warning/40 bg-warning/10 px-4 py-3 text-sm leading-relaxed text-foreground">
            Estás en el navegador de una app (por ejemplo Instagram) y Google
            no permite ingresar desde ahí. Tocá los tres puntos y elegí{' '}
            <strong>Abrir en el navegador</strong>.
          </div>
        )}

        <Button
          onClick={handleGoogleLogin}
          disabled={loading}
          variant="outline"
          size="lg"
          className="mt-8 w-full gap-3"
        >
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
          )}
          Continuar con Google
        </Button>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-blue-pale">
          <Loader2 className="h-8 w-8 animate-spin text-brand" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
