'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardList,
  Sparkles,
  Tag,
  Users,
  Clock,
  ArrowLeft,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const sidebarItems = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/calendario', label: 'Calendario', icon: CalendarDays },
  { href: '/admin/turnos', label: 'Turnos', icon: ClipboardList },
  { href: '/admin/tratamientos', label: 'Tratamientos', icon: Sparkles },
  { href: '/admin/promos', label: 'Promos', icon: Tag },
  { href: '/admin/clientes', label: 'Clientes', icon: Users },
  { href: '/admin/disponibilidad', label: 'Disponibilidad', icon: Clock },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const currentPage = sidebarItems.find((item) => item.href === pathname);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/auth/admin');
    router.refresh();
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-card transition-[translate,visibility] duration-200 lg:visible lg:static lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : 'invisible -translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b px-4">
          <Link href="/admin" className="flex flex-col gap-1">
            <span className="font-serif text-lg leading-none tracking-tight text-foreground">
              Paula Guerendiain
            </span>
            <span className="eyebrow leading-none">Estética integral</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="-mr-2 flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:text-foreground lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
            <span className="sr-only">Cerrar menú</span>
          </button>
        </div>

        <nav aria-label="Administración" className="flex-1 space-y-1 overflow-y-auto py-4 pr-3">
          {sidebarItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex min-h-10 items-center gap-3 rounded-r-md border-l-2 py-2.5 pl-4 pr-3 text-sm font-medium transition-colors duration-200',
                  isActive
                    ? 'border-blue-text bg-blue-pale text-foreground'
                    : 'border-transparent text-muted-foreground hover:bg-blue-pale/60 hover:text-foreground',
                )}
              >
                <item.icon
                  className={cn('h-4 w-4', isActive && 'text-blue-text')}
                  aria-hidden="true"
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t p-3">
          <Link
            href="/"
            className="flex min-h-10 items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:bg-blue-pale/60 hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver al sitio
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex min-h-10 w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main content (min-w-0: wide content like the calendar scrolls inside
          its own box instead of making the page wider than a phone screen) */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-card/90 px-4 backdrop-blur-xs lg:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="-ml-2 flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:text-foreground lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
            <span className="sr-only">Abrir menú</span>
          </button>
          <h1 className="font-serif text-xl text-foreground">
            {currentPage?.label ?? 'Admin'}
          </h1>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
