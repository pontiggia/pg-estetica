'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SITE } from '@/lib/site';
import { createClient } from '@/lib/supabase/client';
import { TrackedAnchor } from '@/components/site/tracked-link';

const navItems = [
  { href: '/reservar', label: 'Reservar' },
  { href: '/mis-turnos', label: 'Mis turnos' },
];

/** Header and footer of the patient pages (booking and "Mis turnos") */
export function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  // Follow the session as it changes (sign in, sign out, expiry) instead of
  // reading it once: a single read can run before the session is ready and
  // leave the header saying "Ingresar" to someone who is signed in.
  useEffect(() => {
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(!!session);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-cream/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-3 px-4">
          <Link
            href="/"
            aria-label="Paula Guerendiain Estética Integral, ir al inicio"
            className="shrink-0"
          >
            <Image
              src="/images/isotipo-paula-celeste.png"
              alt="Paula Guerendiain Estética Integral"
              width={40}
              height={48}
              className="h-11 w-auto mix-blend-multiply"
              priority
            />
          </Link>

          <nav aria-label="Turnos" className="flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  // These pages need a session: a prefetch made while signed
                  // out would cache the redirect to the login page.
                  prefetch={false}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'border-b px-2.5 py-2 text-[13px] transition-colors pointer-coarse:py-3',
                    isActive
                      ? 'border-blue-deep text-foreground'
                      : 'border-transparent text-ink-soft hover:border-blue-deep hover:text-foreground',
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            {signedIn === true && (
              <button
                onClick={handleSignOut}
                className="ml-1 flex h-10 w-10 pointer-coarse:h-11 pointer-coarse:w-11 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-blue-pale hover:text-foreground"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">Cerrar sesión</span>
              </button>
            )}
            {signedIn === false && (
              <Link
                href="/auth/login"
                className="ml-1 rounded-full border border-primary px-3.5 py-2 pointer-coarse:py-3 text-[13px] text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                Ingresar
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-8 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            {SITE.address} · {SITE.city}
          </p>
          <p className="flex flex-wrap gap-x-5 gap-y-2">
            <TrackedAnchor
              href={SITE.whatsappHref}
              target="_blank"
              rel="noreferrer"
              event="whatsapp_click"
              params={{ placement: 'app_footer' }}
              className="inline-flex min-h-11 items-center underline-offset-4 hover:text-foreground hover:underline"
            >
              Consultar por WhatsApp
            </TrackedAnchor>
            <Link
              href="/#politica-de-turnos"
              className="inline-flex min-h-11 items-center underline-offset-4 hover:text-foreground hover:underline"
            >
              Política de cancelación
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
