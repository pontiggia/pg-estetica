'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { ClientLayout } from '@/components/client-layout';
import { AppointmentCard } from '@/components/booking/appointment-card';
import { TrackedAnchor } from '@/components/site/tracked-link';
import { useAppointments, useProfile } from '@/hooks/use-api';
import { track } from '@/lib/analytics';
import { SITE } from '@/lib/site';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function MisTurnosPage() {
  const { profile, loading: profileLoading, error: profileError } = useProfile();
  const {
    appointments,
    loading: appointmentsLoading,
    error: appointmentsError,
    refetch,
    updateAppointmentStatus,
  } = useAppointments(profile?.id ? { client_id: profile.id } : undefined);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const loading = profileLoading || appointmentsLoading;
  const failed = profileError || appointmentsError;

  // Next turns soonest first; the history newest first
  const { upcoming, past } = useMemo(() => {
    const key = (a: { date: string; start_time: string }) => `${a.date}T${a.start_time}`;
    return {
      upcoming: appointments
        .filter((a) => a.status === 'confirmed')
        .sort((a, b) => key(a).localeCompare(key(b))),
      past: appointments
        .filter((a) => a.status !== 'confirmed')
        .sort((a, b) => key(b).localeCompare(key(a))),
    };
  }, [appointments]);

  const closeCancelDialog = () => {
    setCancelId(null);
    setCancelError(null);
  };

  const handleCancel = async () => {
    if (!cancelId || cancelling) return;
    setCancelling(true);
    setCancelError(null);
    try {
      await updateAppointmentStatus(cancelId, 'cancelled', 'Cancelado por la clienta');
      track('booking_cancel');
      closeCancelDialog();
    } catch (err) {
      setCancelError(err instanceof Error ? err.message : 'No se pudo cancelar el turno');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <ClientLayout>
      <div className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Tu agenda</p>
            <h1 className="mt-1 font-serif text-[28px] leading-tight text-foreground sm:text-4xl">
              Mis turnos
            </h1>
          </div>
          <Button asChild>
            <Link href="/reservar" prefetch={false}>
              Reservar turno
            </Link>
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-16 text-sm text-muted-foreground" role="status">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Cargando tus turnos…
          </div>
        ) : failed ? (
          <div role="alert" className="border border-border bg-card px-6 py-10 text-center">
            <p className="text-sm text-destructive">No pudimos cargar tus turnos.</p>
            <Button variant="outline" className="mt-4" onClick={() => refetch()}>
              Reintentar
            </Button>
          </div>
        ) : appointments.length === 0 ? (
          <div className="border border-border bg-card px-6 py-14 text-center">
            <h2 className="font-serif text-2xl text-foreground">Todavía no tenés turnos</h2>
            <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
              Elegí tu tratamiento, el día y el horario. Te lleva menos de un minuto.
            </p>
            <Button asChild size="lg" className="mt-6">
              <Link href="/reservar" prefetch={false}>
                Reservar mi primer turno
              </Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-10">
            <section aria-labelledby="proximos">
              <h2 id="proximos" className="eyebrow mb-3">
                Próximos
              </h2>
              {upcoming.length > 0 ? (
                <div className="space-y-3">
                  {upcoming.map((a) => (
                    <AppointmentCard key={a.id} appointment={a} onCancel={setCancelId} />
                  ))}
                </div>
              ) : (
                <p className="border border-dashed border-input px-4 py-6 text-center text-sm text-muted-foreground">
                  No tenés turnos próximos.
                </p>
              )}
            </section>

            {past.length > 0 && (
              <section aria-labelledby="historial">
                <h2 id="historial" className="eyebrow mb-3">
                  Historial
                </h2>
                <div className="space-y-3">
                  {past.map((a) => (
                    <AppointmentCard key={a.id} appointment={a} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        <p className="mt-10 text-[13px] leading-relaxed text-muted-foreground">
          ¿Necesitás cambiar un turno con menos de 24 horas?{' '}
          <TrackedAnchor
            href={SITE.whatsappHref}
            target="_blank"
            rel="noreferrer"
            event="whatsapp_click"
            params={{ placement: 'mis_turnos' }}
            className="inline-block py-3 text-blue-text underline underline-offset-4"
          >
            Escribile a Paula por WhatsApp
          </TrackedAnchor>
          .
        </p>
      </div>

      <Dialog open={!!cancelId} onOpenChange={(open) => !open && closeCancelDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Cancelar este turno?</DialogTitle>
            <DialogDescription>
              El horario queda libre para otra persona. Si después lo querés de
              nuevo, vas a tener que reservarlo otra vez.
            </DialogDescription>
          </DialogHeader>
          {cancelError && (
            <div
              role="alert"
              className="border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              {cancelError}
            </div>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Conservar turno</Button>
            </DialogClose>
            <Button variant="destructive" onClick={handleCancel} disabled={cancelling}>
              {cancelling && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Sí, cancelar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ClientLayout>
  );
}
