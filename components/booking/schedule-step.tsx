'use client';

import { useEffect, useRef, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { checkDatesAvailabilityBatch, useAvailableSlots } from '@/hooks/use-api';
import { capitalizeFirst, cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface ScheduleStepProps {
  selectedDate: Date | null;
  selectedTime: string | null;
  /** Does the current selection get a promo price on this day (yyyy-MM-dd)? */
  isPromoDay: (date: string) => boolean;
  /** e.g. "Promoción Semana de Navidad: para turnos del 16 al 23 de diciembre" */
  promoHint: string | null;
  /** Shown when a booking failed because the slot was taken meanwhile */
  notice: string | null;
  onSelectDate: (date: Date) => void;
  onSelectTime: (time: string) => void;
  onBack: () => void;
}

const WEEKDAYS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa', 'Do'];

export function ScheduleStep({
  selectedDate,
  selectedTime,
  isPromoDay,
  promoHint,
  notice,
  onSelectDate,
  onSelectTime,
  onBack,
}: ScheduleStepProps) {
  const [currentMonth, setCurrentMonth] = useState(() => selectedDate ?? new Date());
  const slotsRef = useRef<HTMLElement>(null);

  // Days of the visible month that still have a free slot. The server decides
  // this, because only it can see every booking (patients only see their own)
  // and every block.
  const monthKey = format(currentMonth, 'yyyy-MM');
  const [bookable, setBookable] = useState<{
    month: string;
    dates: Record<string, boolean>;
  } | null>(null);
  const [datesError, setDatesError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  // Results of another month are never used for the visible one
  const bookableDates = bookable?.month === monthKey ? bookable.dates : null;

  useEffect(() => {
    // Bookings open from tomorrow on
    const today = startOfDay(new Date());
    const dates = eachDayOfInterval({
      start: startOfMonth(currentMonth),
      end: endOfMonth(currentMonth),
    })
      .filter((day) => isAfter(day, today))
      .map((day) => format(day, 'yyyy-MM-dd'));

    let cancelled = false;
    setDatesError(false);
    checkDatesAvailabilityBatch(dates)
      .then((result) => {
        if (!cancelled) setBookable({ month: monthKey, dates: result });
      })
      .catch(() => {
        if (!cancelled) setDatesError(true);
      });

    return () => {
      cancelled = true;
    };
    // currentMonth is represented by monthKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthKey, reloadKey]);

  const dateStr = selectedDate ? format(selectedDate, 'yyyy-MM-dd') : null;
  const {
    slots,
    loading: slotsLoading,
    error: slotsError,
    refetch: refetchSlots,
  } = useAvailableSlots(dateStr);

  const calendarDays = eachDayOfInterval({
    start: startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 }),
  });

  const monthHasFreeDay =
    bookableDates !== null && Object.values(bookableDates).some(Boolean);
  const anyPromoDayVisible =
    bookableDates !== null &&
    Object.entries(bookableDates).some(([date, free]) => free && isPromoDay(date));

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="mb-4 flex items-center gap-1 text-[13px] text-ink-soft underline-offset-4 hover:text-foreground hover:underline pointer-coarse:mb-1 pointer-coarse:min-h-11"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Cambiar tratamiento
      </button>

      <h1 className="font-serif text-[28px] leading-tight text-foreground sm:text-4xl">
        ¿Cuándo te queda bien?
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
        Elegí el día y después el horario. Se puede reservar a partir de mañana.
      </p>

      {notice && (
        <div
          role="alert"
          className="mt-5 border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {notice}
        </div>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-start">
        <section aria-label="Calendario" className="border border-border bg-card p-2.5 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              disabled={isSameMonth(currentMonth, new Date())}
              className="flex h-10 w-10 pointer-coarse:h-11 pointer-coarse:w-11 items-center justify-center rounded-full text-ink-soft hover:bg-blue-pale hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              <span className="sr-only">Mes anterior</span>
            </button>
            <p className="font-serif text-lg text-foreground" aria-live="polite">
              {capitalizeFirst(format(currentMonth, 'MMMM yyyy', { locale: es }))}
            </p>
            <button
              type="button"
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="flex h-10 w-10 pointer-coarse:h-11 pointer-coarse:w-11 items-center justify-center rounded-full text-ink-soft hover:bg-blue-pale hover:text-foreground"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
              <span className="sr-only">Mes siguiente</span>
            </button>
          </div>

          <div className="grid grid-cols-7 text-center" aria-hidden="true">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1.5 text-xs text-muted-foreground">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
            {calendarDays.map((day) => {
              const key = format(day, 'yyyy-MM-dd');
              const inMonth = isSameMonth(day, currentMonth);
              const free = inMonth && !datesError && bookableDates?.[key] === true;
              const isSelected = !!selectedDate && isSameDay(day, selectedDate);
              const promo = free && isPromoDay(key);

              if (!inMonth) return <span key={key} aria-hidden="true" />;

              return (
                <button
                  key={key}
                  type="button"
                  disabled={!free}
                  aria-pressed={isSelected}
                  aria-label={`${format(day, "EEEE d 'de' MMMM", { locale: es })}${
                    free ? (promo ? ', con precio promo' : '') : ', sin horarios'
                  }`}
                  onClick={() => {
                    // Same date again: its slots may have changed meanwhile
                    if (isSelected) refetchSlots();
                    onSelectDate(day);
                    // On a phone the times are below the calendar
                    requestAnimationFrame(() =>
                      slotsRef.current?.scrollIntoView({ block: 'nearest' }),
                    );
                  }}
                  className={cn(
                    'relative flex aspect-square w-full items-center justify-center rounded-full text-sm tabular-nums transition-colors',
                    !free && 'text-muted-foreground/40',
                    free && !isSelected && 'text-foreground hover:bg-blue-pale',
                    isSelected && 'bg-primary text-primary-foreground',
                  )}
                >
                  {format(day, 'd')}
                  {promo && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute bottom-1 h-1 w-1 rounded-full',
                        isSelected ? 'bg-blue' : 'bg-blue-text',
                      )}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-3 min-h-5 text-center text-xs text-muted-foreground">
            {datesError ? (
              <span role="alert" className="text-destructive">
                No pudimos cargar los días disponibles.{' '}
                <button
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                  className="font-bold underline underline-offset-2"
                >
                  Reintentar
                </button>
              </span>
            ) : !bookableDates ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Buscando días disponibles…
              </span>
            ) : !monthHasFreeDay ? (
              <span>
                No quedan turnos este mes.{' '}
                <button
                  type="button"
                  onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                  className="font-bold text-foreground underline underline-offset-2"
                >
                  Ver el mes siguiente
                </button>
              </span>
            ) : anyPromoDayVisible ? (
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-blue-text" />
                Días con precio promo
              </span>
            ) : null}
          </div>

          {promoHint && (
            <p className="mt-3 border-t border-border pt-3 text-[13px] leading-relaxed text-ink-soft">
              {promoHint}
            </p>
          )}
        </section>

        <section ref={slotsRef} aria-label="Horarios" className="min-h-40 scroll-mb-6">
          {!selectedDate ? (
            <p className="border border-dashed border-input px-4 py-10 text-center text-sm text-muted-foreground">
              Elegí un día para ver los horarios libres.
            </p>
          ) : (
            <>
              <h2 className="font-serif text-xl text-foreground">
                {capitalizeFirst(format(selectedDate, "EEEE d 'de' MMMM", { locale: es }))}
              </h2>
              {slotsLoading ? (
                <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Buscando horarios…
                </div>
              ) : slotsError ? (
                <div role="alert" className="py-6">
                  <p className="text-sm text-destructive">No pudimos cargar los horarios.</p>
                  <Button variant="outline" size="sm" className="mt-3" onClick={() => refetchSlots()}>
                    Reintentar
                  </Button>
                </div>
              ) : slots.length === 0 ? (
                <p className="py-6 text-sm text-muted-foreground">
                  Ya no quedan horarios para este día. Probá con otro.
                </p>
              ) : (
                <>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    {slots.length === 1
                      ? 'Queda 1 horario'
                      : `Quedan ${slots.length} horarios`}
                    . Tocá uno para continuar.
                  </p>
                  <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-3">
                    {slots.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        aria-pressed={selectedTime === slot}
                        onClick={() => onSelectTime(slot)}
                        className={cn(
                          'h-12 rounded-full border text-[15px] tabular-nums transition-colors',
                          selectedTime === slot
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-input bg-card text-foreground hover:border-blue-text hover:bg-blue-pale',
                        )}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
