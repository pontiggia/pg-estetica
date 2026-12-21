'use client';

import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarDays, ChevronLeft, Clock, Loader2, MapPin } from 'lucide-react';
import { formatPrice } from '@/lib/catalog';
import { SITE } from '@/lib/site';
import { capitalizeFirst } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { totalOf, type PricedTreatment } from './booking-types';
import { Price } from './price';

interface ConfirmStepProps {
  date: Date;
  time: string;
  /** Selected treatments priced for the chosen date */
  items: PricedTreatment[];
  /** Promos the selection would have had on another date */
  missedPromoTitles: string[];
  phone: string;
  onPhoneChange: (phone: string) => void;
  submitting: boolean;
  error: string | null;
  onBack: () => void;
  onChangeDate: () => void;
  onConfirm: () => void;
}

/** At least 8 digits: enough to tell a phone number from a typo */
export function isPhoneValid(phone: string): boolean {
  return phone.replace(/\D/g, '').length >= 8;
}

export function ConfirmStep({
  date,
  time,
  items,
  missedPromoTitles,
  phone,
  onPhoneChange,
  submitting,
  error,
  onBack,
  onChangeDate,
  onConfirm,
}: ConfirmStepProps) {
  const total = totalOf(items);
  const saving = total.listAmount - total.amount;
  const phoneOk = isPhoneValid(phone);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onConfirm();
      }}
    >
      <button
        type="button"
        onClick={onBack}
        className="mb-4 flex items-center gap-1 text-[13px] text-ink-soft underline-offset-4 hover:text-foreground hover:underline pointer-coarse:mb-1 pointer-coarse:min-h-11"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Cambiar día u horario
      </button>

      <h1 className="font-serif text-[28px] leading-tight text-foreground sm:text-4xl">
        Revisá y confirmá
      </h1>

      <div className="mt-6 border border-border bg-card">
        <dl className="grid gap-3 border-b border-border px-5 py-4 text-[15px] sm:grid-cols-3">
          <div className="flex items-center gap-2.5">
            <CalendarDays className="h-4 w-4 shrink-0 text-blue-text" aria-hidden="true" />
            <dt className="sr-only">Día</dt>
            <dd>{capitalizeFirst(format(date, "EEEE d 'de' MMMM", { locale: es }))}</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 shrink-0 text-blue-text" aria-hidden="true" />
            <dt className="sr-only">Horario</dt>
            <dd className="tabular-nums">{time} hs · 1 hora</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 shrink-0 text-blue-text" aria-hidden="true" />
            <dt className="sr-only">Lugar</dt>
            <dd>{SITE.address}</dd>
          </div>
        </dl>

        <ul>
          {items.map(({ treatment, price, promo }) => (
            <li
              key={treatment.id}
              className="flex items-center justify-between gap-4 border-b border-border px-5 py-3.5"
            >
              <div className="min-w-0">
                <p className="text-[15px] leading-snug text-foreground">{treatment.name}</p>
                {promo && (
                  <p className="mt-0.5 text-[13px] text-blue-text">{promo.title}</p>
                )}
              </div>
              <Price price={price} note={treatment.price_note} />
            </li>
          ))}
        </ul>

        <div className="flex items-baseline justify-between gap-4 px-5 py-4">
          <p className="text-[13px] text-muted-foreground">
            Total a abonar en el consultorio
            {saving > 0 && (
              <span className="mt-0.5 block text-blue-text">
                Ahorrás {formatPrice(saving)} con la promo
              </span>
            )}
          </p>
          <p className="text-xl font-bold tabular-nums text-foreground">
            {total.hasAnyPrice ? formatPrice(total.amount) : 'A consultar'}
            {total.hasAnyPrice && total.partial && (
              <span className="block text-right text-xs font-normal text-muted-foreground">
                + a consultar
              </span>
            )}
          </p>
        </div>
      </div>

      {missedPromoTitles.length > 0 && (
        <div className="mt-4 border border-warning/40 bg-warning/10 px-4 py-3 text-sm leading-relaxed text-foreground">
          {missedPromoTitles.length === 1
            ? `La promo “${missedPromoTitles[0]}” no aplica`
            : `Las promos ${missedPromoTitles.map((t) => `“${t}”`).join(' y ')} no aplican`}{' '}
          para el día que elegiste.{' '}
          <button
            type="button"
            onClick={onChangeDate}
            className="font-bold underline underline-offset-4"
          >
            Elegir otro día
          </button>
        </div>
      )}

      <div className="mt-6">
        <Label htmlFor="booking-phone" className="text-[15px]">
          Tu WhatsApp o teléfono
        </Label>
        <Input
          id="booking-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="Ej: 291 504 6426"
          value={phone}
          onChange={(e) => onPhoneChange(e.target.value)}
          aria-describedby="booking-phone-help"
          className="mt-2 h-12 text-base"
          required
        />
        <p id="booking-phone-help" className="mt-1.5 text-[13px] text-muted-foreground">
          Paula lo usa solo para avisarte si hay algún cambio con tu turno.
        </p>
      </div>

      <div className="mt-6 border-l-2 border-blue-deep bg-blue-pale px-4 py-3 text-[13px] leading-relaxed text-ink-soft">
        <strong className="text-foreground">Política de cancelación.</strong> Podés
        cancelar o reprogramar hasta 24 horas antes. Pasado ese plazo el turno se
        abona; en los packs, la sesión se considera utilizada.
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <Button type="submit" size="lg" className="mt-6 w-full" disabled={!phoneOk || submitting}>
        {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {submitting ? 'Reservando…' : 'Confirmar turno'}
      </Button>
      {!phoneOk && phone.trim() !== '' && (
        <p className="mt-2 text-center text-[13px] text-muted-foreground">
          Revisá el teléfono: faltan números.
        </p>
      )}
    </form>
  );
}
