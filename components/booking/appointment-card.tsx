'use client';

import { differenceInHours, format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatPrice } from '@/lib/catalog';
import { cn } from '@/lib/utils';
import type { Appointment } from '@/lib/types';
import { Button } from '@/components/ui/button';

const statusConfig = {
  confirmed: { label: 'Confirmado', className: 'bg-blue-pale text-blue-text' },
  cancelled: { label: 'Cancelado', className: 'bg-destructive/10 text-destructive' },
  completed: { label: 'Realizado', className: 'bg-success/10 text-success' },
};

interface AppointmentCardProps {
  appointment: Appointment;
  onCancel?: (id: string) => void;
  showClient?: boolean;
}

export function AppointmentCard({ appointment, onCancel, showClient }: AppointmentCardProps) {
  const start = parseISO(`${appointment.date}T${appointment.start_time}`);
  const hoursUntil = differenceInHours(start, new Date());
  const canCancel = appointment.status === 'confirmed' && hoursUntil > 24;
  const status = statusConfig[appointment.status];
  const treatments = appointment.treatments ?? [];
  const priced = treatments.filter((t) => t.unit_price != null);
  const total = priced.reduce((sum, t) => sum + (t.unit_price ?? 0), 0);
  const cancelled = appointment.status === 'cancelled';

  return (
    <article className="flex gap-4 border border-border bg-card p-4">
      {/* Date block: the first thing to find when scanning a list of turns */}
      <div
        className={cn(
          'flex w-14 shrink-0 flex-col items-center justify-center self-start border border-border py-2 text-center',
          cancelled ? 'text-muted-foreground' : 'text-foreground',
        )}
      >
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
          {format(start, 'MMM', { locale: es }).replace('.', '')}
        </span>
        <span className="font-serif text-2xl leading-none tabular-nums">
          {format(start, 'd')}
        </span>
        <span className="mt-0.5 text-[11px] uppercase tracking-wider text-muted-foreground">
          {format(start, 'EEE', { locale: es }).replace('.', '')}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-[15px] tabular-nums text-foreground">
            {appointment.start_time} a {appointment.end_time} hs
          </p>
          <span
            className={cn(
              'rounded-full px-2.5 py-0.5 text-xs font-bold',
              status.className,
            )}
          >
            {status.label}
          </span>
        </div>

        {showClient && appointment.client && (
          <p className="mt-1 text-[15px] font-bold text-foreground">
            {appointment.client.full_name}
          </p>
        )}

        {treatments.length > 0 && (
          <ul className="mt-2 space-y-1">
            {treatments.map((t) => (
              <li
                key={t.id}
                className="flex items-baseline justify-between gap-3 text-sm text-ink-soft"
              >
                <span className="min-w-0">
                  {t.name}
                  {t.promotion && (
                    <span className="block text-xs text-blue-text">{t.promotion.title}</span>
                  )}
                </span>
                {t.unit_price != null && (
                  <span className="shrink-0 tabular-nums">{formatPrice(t.unit_price)}</span>
                )}
              </li>
            ))}
          </ul>
        )}

        {priced.length > 1 && (
          <p className="mt-2 flex justify-between border-t border-border pt-2 text-sm">
            <span className="text-muted-foreground">Total</span>
            <span className="font-bold tabular-nums text-foreground">
              {formatPrice(total)}
            </span>
          </p>
        )}

        {appointment.notes && (
          <p className="mt-2 text-[13px] italic text-muted-foreground">{appointment.notes}</p>
        )}

        {canCancel && onCancel && (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-3 mt-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => onCancel(appointment.id)}
          >
            Cancelar turno
          </Button>
        )}

        {appointment.status === 'confirmed' && !canCancel && hoursUntil > 0 && (
          <p className="mt-2 text-[13px] text-muted-foreground">
            Faltan menos de 24 hs: ya no se puede cancelar desde acá.
          </p>
        )}
      </div>
    </article>
  );
}
