import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Check } from 'lucide-react';
import { formatPrice } from '@/lib/catalog';
import { SITE } from '@/lib/site';
import type { BookedTreatment } from '@/lib/types';
import { capitalizeFirst } from '@/lib/utils';
import { Button } from '@/components/ui/button';

/** Link that opens Google Calendar with the appointment filled in */
function googleCalendarUrl(date: Date, time: string, treatments: string): string {
  const day = format(date, 'yyyyMMdd');
  const [h, m] = time.split(':').map(Number);
  const start = `${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}00`;
  const end = `${String(h + 1).padStart(2, '0')}${String(m).padStart(2, '0')}00`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: 'Turno con Paula Guerendiain',
    dates: `${day}T${start}/${day}T${end}`,
    ctz: 'America/Argentina/Buenos_Aires',
    details: treatments,
    location: `${SITE.address}, ${SITE.city}`,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

export function SuccessStep({
  date,
  time,
  treatments,
}: {
  date: Date;
  time: string;
  /** As the booking was saved, with the prices the server applied */
  treatments: BookedTreatment[];
}) {
  const priced = treatments.filter((t) => t.unit_price !== null);
  const total = priced.reduce((sum, t) => sum + (t.unit_price ?? 0), 0);
  const names = treatments.map((t) => t.name).join(', ');

  return (
    <div className="mx-auto max-w-lg border border-border bg-card px-6 py-10 text-center shadow-soft">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-pale text-blue-text">
        <Check className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="eyebrow mt-6">Listo</p>
      <h1 className="mt-2 font-serif text-3xl text-foreground" tabIndex={-1} id="booking-done">
        Tu turno está reservado
      </h1>
      <p className="mt-4 text-lg text-foreground">
        {capitalizeFirst(format(date, "EEEE d 'de' MMMM", { locale: es }))} a las{' '}
        <span className="tabular-nums">{time} hs</span>
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {SITE.address} · {SITE.city}
      </p>

      <ul className="mt-6 border-y border-border text-left">
        {treatments.map((t) => (
          <li
            key={t.id}
            className="flex items-baseline justify-between gap-4 border-b border-border py-3 last:border-b-0"
          >
            <span className="text-[15px] text-foreground">
              {t.name}
              {t.promotion && (
                <span className="block text-[13px] text-blue-text">{t.promotion.title}</span>
              )}
            </span>
            <span className="shrink-0 text-[15px] tabular-nums text-foreground">
              {t.unit_price !== null ? formatPrice(t.unit_price) : 'A consultar'}
            </span>
          </li>
        ))}
      </ul>
      {priced.length > 0 && (
        <p className="mt-3 flex items-baseline justify-between text-[15px]">
          <span className="text-muted-foreground">Total a abonar en el consultorio</span>
          <span className="font-bold tabular-nums text-foreground">
            {formatPrice(total)}
            {priced.length < treatments.length && ' + a consultar'}
          </span>
        </p>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Button asChild size="lg">
          <Link href="/mis-turnos">Ver mis turnos</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <a href={googleCalendarUrl(date, time, names)} target="_blank" rel="noreferrer">
            Agregar al calendario
          </a>
        </Button>
      </div>
      <p className="mt-6 text-[13px] leading-relaxed text-muted-foreground">
        Si necesitás cancelar, hacelo desde “Mis turnos” hasta 24 horas antes.
      </p>
    </div>
  );
}
