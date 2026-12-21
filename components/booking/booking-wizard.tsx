'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { format } from 'date-fns';
import { Loader2 } from 'lucide-react';
import { track } from '@/lib/analytics';
import { todayInArgentina } from '@/lib/availability';
import { isTreatmentCategory } from '@/lib/catalog';
import { priceTreatment, promoDatesLabel, promoVisibleOn } from '@/lib/pricing';
import type { BookedTreatment, Promotion, Treatment } from '@/lib/types';
import { usePromotions, useProfile, useTreatments } from '@/hooks/use-api';
import { Button } from '@/components/ui/button';
import type { BookingStep, PricedTreatment } from './booking-types';
import { ConfirmStep, isPhoneValid } from './confirm-step';
import { ScheduleStep } from './schedule-step';
import { StepIndicator } from './step-indicator';
import { SuccessStep } from './success-step';
import { TreatmentStep, type TreatmentFilter } from './treatment-step';

function priced(
  treatments: Treatment[],
  promos: Promotion[],
  date?: string,
): PricedTreatment[] {
  return treatments.map((treatment) => {
    const price = priceTreatment(treatment, promos, date);
    return {
      treatment,
      price,
      promo: promos.find((p) => p.id === price.promotionId) ?? null,
    };
  });
}

/** Booking flow: treatment -> day and time -> confirm */
export function BookingWizard() {
  const searchParams = useSearchParams();
  const [step, setStep] = useState<BookingStep>('treatments');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [filter, setFilter] = useState<TreatmentFilter>(() => {
    const promoId = searchParams.get('promo');
    if (promoId) return { kind: 'promo', promoId };
    const category = searchParams.get('categoria');
    return isTreatmentCategory(category)
      ? { kind: 'category', category }
      : { kind: 'all' };
  });
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [scheduleNotice, setScheduleNotice] = useState<string | null>(null);
  const [booked, setBooked] = useState<BookedTreatment[] | null>(null);

  const {
    activeTreatments,
    loading: treatmentsLoading,
    error: treatmentsError,
    refetch: refetchTreatments,
  } = useTreatments();
  // Promos are an extra: if they cannot be loaded, booking goes on at the
  // regular prices (the server prices the booking either way).
  const { promotions } = usePromotions();
  const { profile, loading: profileLoading, error: profileError } = useProfile();

  const today = todayInArgentina();
  const advertised = useMemo(
    () => promotions.filter((promo) => promoVisibleOn(promo, today)),
    [promotions, today],
  );

  // Catalog prices: before a day is chosen, every promo still running counts
  const catalog = useMemo(
    () => priced(activeTreatments, advertised),
    [activeTreatments, advertised],
  );
  const selectedTreatments = useMemo(
    () => activeTreatments.filter((t) => selectedIds.includes(t.id)),
    [activeTreatments, selectedIds],
  );

  const dateStr = selectedDate ? format(selectedDate, 'yyyy-MM-dd') : null;
  // Prices for the chosen day: what the server will charge
  const dated = useMemo(
    () => (dateStr ? priced(selectedTreatments, promotions, dateStr) : []),
    [selectedTreatments, promotions, dateStr],
  );

  const selectedCatalog = catalog.filter((item) =>
    selectedIds.includes(item.treatment.id),
  );
  const selectedPromos = [
    ...new Map(
      selectedCatalog
        .filter((item) => item.promo)
        .map((item) => [item.promo!.id, item.promo!]),
    ).values(),
  ];
  const promoHint =
    selectedPromos
      .map((promo) => {
        const dates = promoDatesLabel(promo);
        return dates ? `${promo.title}: ${dates.toLowerCase()}.` : null;
      })
      .filter(Boolean)
      .join(' ') || null;
  // Promos shown in the list that the chosen day leaves without any discount
  const missedPromoTitles = [
    ...new Set(
      selectedCatalog
        .filter(
          (item) =>
            item.promo &&
            !dated.find((d) => d.treatment.id === item.treatment.id)?.promo,
        )
        .map((item) => item.promo!.title),
    ),
  ];

  const isPromoDay = useCallback(
    (date: string) =>
      selectedTreatments.some(
        (t) => priceTreatment(t, promotions, date).promotionId !== null,
      ),
    [selectedTreatments, promotions],
  );

  // A promo filter from the link is dropped if that promo is not running
  const effectiveFilter: TreatmentFilter =
    filter.kind === 'promo' &&
    !catalog.some((item) => item.promo?.id === filter.promoId)
      ? { kind: 'all' }
      : filter;

  // Pre-fill the phone from the profile
  useEffect(() => {
    if (profile?.phone) setPhone(profile.phone);
  }, [profile]);

  // Each step starts at the top of the page
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [step]);

  const goTo = useCallback((next: BookingStep) => {
    setError(null);
    setStep(next);
  }, []);

  const toggleTreatment = useCallback(
    (treatment: Treatment) => {
      const adding = !selectedIds.includes(treatment.id);
      if (adding) {
        const item = catalog.find((c) => c.treatment.id === treatment.id);
        track('treatment_select', {
          treatment: treatment.name,
          category: treatment.category,
          promo: item?.promo?.title,
        });
      }
      setSelectedIds((prev) =>
        adding ? [...prev, treatment.id] : prev.filter((id) => id !== treatment.id),
      );
    },
    [catalog, selectedIds],
  );

  const handleSelectDate = useCallback((date: Date) => {
    setSelectedDate(date);
    setSelectedTime(null);
    setScheduleNotice(null);
    track('date_select', { date: format(date, 'yyyy-MM-dd') });
  }, []);

  const handleSelectTime = useCallback(
    (time: string) => {
      setSelectedTime(time);
      setScheduleNotice(null);
      track('time_select', { time });
      goTo('confirm');
    },
    [goTo],
  );

  const handleConfirm = useCallback(async () => {
    if (
      submittingRef.current ||
      !dateStr ||
      !selectedTime ||
      selectedIds.length === 0 ||
      !profile ||
      !isPhoneValid(phone)
    )
      return;

    // Block a second click right away: otherwise both clicks book, the
    // second one fails and its error hides the booking that did go through.
    submittingRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      // Keep the phone on the profile; a failure here must not stop the booking
      if (profile.phone !== phone.trim()) {
        await fetch('/api/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: phone.trim() }),
        }).catch(() => undefined);
      }

      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: profile.id,
          date: dateStr,
          start_time: selectedTime,
          treatment_ids: selectedIds,
        }),
      });

      if (res.ok) {
        const appointment: { treatments?: BookedTreatment[] } = await res
          .json()
          .catch(() => ({}));
        // What the server saved; if it did not say, what was on screen
        const saved =
          appointment.treatments ??
          dated.map(({ treatment, price, promo }) => ({
            id: treatment.id,
            name: treatment.name,
            list_price: price.listPrice,
            unit_price: price.unitPrice,
            promotion: promo ? { id: promo.id, title: promo.title } : null,
          }));
        setBooked(saved);
        track('booking_complete', {
          value: saved.reduce((sum, t) => sum + (t.unit_price ?? 0), 0),
          currency: 'ARS',
          treatments: saved.length,
          promo: saved.find((t) => t.promotion)?.promotion?.title,
          date: dateStr,
        });
        setStep('done');
      } else if (res.status === 409) {
        track('booking_error', { reason: 'slot_taken' });
        setSelectedTime(null);
        setScheduleNotice(
          'Ese horario se acaba de ocupar. Elegí otro, por favor.',
        );
        setStep('schedule');
      } else if (res.status === 401) {
        track('booking_error', { reason: 'session_expired' });
        setError('Tu sesión venció. Volvé a ingresar para reservar.');
      } else {
        const body: { error?: string } = await res.json().catch(() => ({}));
        track('booking_error', { reason: `http_${res.status}` });
        setError(
          res.status === 400 && body.error
            ? body.error
            : 'No pudimos reservar el turno. Intentá de nuevo.',
        );
      }
    } catch {
      track('booking_error', { reason: 'network' });
      setError('Error de conexión. Revisá tu internet e intentá de nuevo.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [dateStr, selectedTime, selectedIds, profile, phone, dated]);

  const shell = 'mx-auto w-full max-w-3xl px-4 py-8 sm:py-10';

  if (step === 'done' && selectedDate && selectedTime && booked) {
    return (
      <div className={shell}>
        <SuccessStep date={selectedDate} time={selectedTime} treatments={booked} />
      </div>
    );
  }

  if (treatmentsLoading || profileLoading) {
    return (
      <div className={shell}>
        <div
          className="flex items-center gap-2 py-16 text-sm text-muted-foreground"
          role="status"
        >
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Cargando tratamientos…
        </div>
      </div>
    );
  }

  if (profileError || !profile) {
    return (
      <div className={shell}>
        <div role="alert" className="border border-border bg-card px-6 py-10 text-center">
          <h1 className="font-serif text-2xl text-foreground">
            Necesitás ingresar para reservar
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            No pudimos cargar tu cuenta. Ingresá de nuevo y seguí con tu turno.
          </p>
          <Button asChild className="mt-6">
            <Link href="/auth/login?next=/reservar">Ingresar</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (treatmentsError) {
    return (
      <div className={shell}>
        <div role="alert" className="border border-border bg-card px-6 py-10 text-center">
          <p className="text-sm text-destructive">
            No pudimos cargar los tratamientos.
          </p>
          <Button variant="outline" className="mt-4" onClick={() => refetchTreatments()}>
            Reintentar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={shell}>
      <div className="mb-7">
        <StepIndicator current={step} onGoTo={goTo} />
      </div>

      {step === 'treatments' && (
        <TreatmentStep
          items={catalog}
          promos={advertised}
          selectedIds={selectedIds}
          filter={effectiveFilter}
          onFilterChange={setFilter}
          onToggle={toggleTreatment}
          onContinue={() => goTo('schedule')}
        />
      )}

      {step === 'schedule' && (
        <ScheduleStep
          selectedDate={selectedDate}
          selectedTime={selectedTime}
          isPromoDay={isPromoDay}
          promoHint={promoHint}
          notice={scheduleNotice}
          onSelectDate={handleSelectDate}
          onSelectTime={handleSelectTime}
          onBack={() => goTo('treatments')}
        />
      )}

      {step === 'confirm' && selectedDate && selectedTime && (
        <ConfirmStep
          date={selectedDate}
          time={selectedTime}
          items={dated}
          missedPromoTitles={missedPromoTitles}
          phone={phone}
          onPhoneChange={setPhone}
          submitting={submitting}
          error={error}
          onBack={() => goTo('schedule')}
          onChangeDate={() => goTo('schedule')}
          onConfirm={handleConfirm}
        />
      )}
    </div>
  );
}
