'use client';

import { useMemo } from 'react';
import { Check, Plus, Sparkles, X } from 'lucide-react';
import { CATEGORIES, formatPrice, groupByCategory } from '@/lib/catalog';
import { promoBadge, promoDatesLabel } from '@/lib/pricing';
import type { Promotion, Treatment, TreatmentCategory } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { totalOf, type PricedTreatment } from './booking-types';
import { Price } from './price';

export type TreatmentFilter =
  | { kind: 'all' }
  | { kind: 'category'; category: TreatmentCategory }
  | { kind: 'promo'; promoId: string };

interface TreatmentStepProps {
  /** Every bookable treatment with its catalog price */
  items: PricedTreatment[];
  /** Promos worth advertising today */
  promos: Promotion[];
  selectedIds: string[];
  filter: TreatmentFilter;
  onFilterChange: (filter: TreatmentFilter) => void;
  onToggle: (treatment: Treatment) => void;
  onContinue: () => void;
}

function PromoCard({
  promo,
  count,
  active,
  onSelect,
}: {
  promo: Promotion;
  count: number;
  active: boolean;
  onSelect: () => void;
}) {
  const dates = promoDatesLabel(promo);
  return (
    <article
      className={cn(
        'relative flex min-w-[260px] flex-1 snap-start flex-col overflow-hidden border bg-linear-to-br from-[#f8fcfc] via-blue-pale to-[#f2e9dd] p-5',
        active ? 'border-blue-text' : 'border-blue-deep/40',
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full border border-blue-deep/25 shadow-[0_0_0_18px_rgb(255_255_255/0.25)]"
      />
      <p className="eyebrow flex items-center gap-1.5">
        <Sparkles className="h-3 w-3" aria-hidden="true" />
        Promoción
      </p>
      <h3 className="mt-2 font-serif text-[22px] leading-tight text-foreground">
        {promo.title}
      </h3>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="font-serif text-2xl text-blue-text">
          {promoBadge(promo, formatPrice)}
        </span>
        <span className="text-[13px] text-ink-soft">
          {promo.kind === 'fixed_price' ? 'cada tratamiento' : 'de descuento'}
        </span>
      </p>
      {dates && <p className="mt-1 text-[13px] text-ink-soft">{dates}</p>}
      <Button
        type="button"
        variant={active ? 'default' : 'brand'}
        size="sm"
        className="relative mt-4 self-start"
        onClick={onSelect}
        aria-pressed={active}
      >
        {active
          ? 'Viendo esta promo'
          : `Ver ${count} ${count === 1 ? 'tratamiento' : 'tratamientos'}`}
      </Button>
    </article>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[13px] transition-colors pointer-coarse:h-11',
        active
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-input bg-card text-ink-soft hover:border-blue-deep hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

function TreatmentRow({
  item,
  selected,
  onToggle,
}: {
  item: PricedTreatment;
  selected: boolean;
  onToggle: () => void;
}) {
  const { treatment, price, promo } = item;
  const inputId = `treatment-${treatment.id}`;

  return (
    <li>
      <label
        htmlFor={inputId}
        className={cn(
          'flex cursor-pointer items-center gap-3 border-b border-border px-4 py-3.5 transition-colors last:border-b-0',
          selected ? 'bg-blue-pale' : 'hover:bg-blue-pale/50',
        )}
      >
        <input
          id={inputId}
          type="checkbox"
          checked={selected}
          onChange={onToggle}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring',
            selected
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-input bg-card text-ink-soft',
          )}
        >
          {selected ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] leading-snug text-foreground">
            {treatment.name}
          </span>
          {treatment.description && (
            <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">
              {treatment.description}
            </span>
          )}
          {promo && (
            <span className="mt-1 flex items-center gap-1 text-xs font-bold text-blue-text">
              <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
              {promo.title}
            </span>
          )}
        </span>
        <Price price={price} note={treatment.price_note} />
      </label>
    </li>
  );
}

export function TreatmentStep({
  items,
  promos,
  selectedIds,
  filter,
  onFilterChange,
  onToggle,
  onContinue,
}: TreatmentStepProps) {
  // How many treatments each promo actually makes cheaper
  const reachByPromo = useMemo(() => {
    const reach = new Map<string, number>();
    for (const { promo } of items) {
      if (promo) reach.set(promo.id, (reach.get(promo.id) ?? 0) + 1);
    }
    return reach;
  }, [items]);

  const shownPromos = promos.filter((p) => (reachByPromo.get(p.id) ?? 0) > 0);
  const categoriesInUse = CATEGORIES.filter((c) =>
    items.some((item) => item.treatment.category === c.id),
  );

  const visible = items.filter((item) => {
    if (filter.kind === 'category') return item.treatment.category === filter.category;
    if (filter.kind === 'promo') return item.promo?.id === filter.promoId;
    return true;
  });

  const byId = new Map(visible.map((item) => [item.treatment.id, item]));
  const groups = groupByCategory(visible.map((item) => item.treatment));
  const selected = items.filter((item) => selectedIds.includes(item.treatment.id));
  const total = totalOf(selected);
  const activePromo =
    filter.kind === 'promo' ? promos.find((p) => p.id === filter.promoId) : undefined;

  return (
    <div className="pb-28">
      <h1 className="font-serif text-[28px] leading-tight text-foreground sm:text-4xl">
        ¿Qué te querés hacer?
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
        Elegí uno o más tratamientos para tu turno. Cada turno dura una hora.
      </p>

      {shownPromos.length > 0 && (
        <section aria-label="Promociones vigentes" className="mt-6">
          <div className="scrollbar-none -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
            {shownPromos.map((promo) => (
              <PromoCard
                key={promo.id}
                promo={promo}
                count={reachByPromo.get(promo.id) ?? 0}
                active={filter.kind === 'promo' && filter.promoId === promo.id}
                onSelect={() =>
                  onFilterChange(
                    filter.kind === 'promo' && filter.promoId === promo.id
                      ? { kind: 'all' }
                      : { kind: 'promo', promoId: promo.id },
                  )
                }
              />
            ))}
          </div>
        </section>
      )}

      <div className="sticky top-16 z-20 -mx-4 mt-5 border-b border-border bg-cream/95 px-4 py-3 backdrop-blur-sm">
        <div
          className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4"
          role="group"
          aria-label="Filtrar tratamientos"
        >
          <Chip active={filter.kind === 'all'} onClick={() => onFilterChange({ kind: 'all' })}>
            Todos
          </Chip>
          {categoriesInUse.map((category) => (
            <Chip
              key={category.id}
              active={filter.kind === 'category' && filter.category === category.id}
              onClick={() => onFilterChange({ kind: 'category', category: category.id })}
            >
              {category.short}
            </Chip>
          ))}
          {activePromo && (
            <Chip active onClick={() => onFilterChange({ kind: 'all' })}>
              {activePromo.title}
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">Quitar filtro</span>
            </Chip>
          )}
        </div>
      </div>

      {groups.length === 0 ? (
        <p className="mt-8 text-center text-sm text-muted-foreground">
          No hay tratamientos para mostrar con este filtro.{' '}
          <button
            type="button"
            className="underline underline-offset-4"
            onClick={() => onFilterChange({ kind: 'all' })}
          >
            Ver todos
          </button>
        </p>
      ) : (
        groups.map(({ category, treatments }) => (
          <section key={category.id} aria-labelledby={`cat-${category.id}`} className="mt-6">
            <h2
              id={`cat-${category.id}`}
              className="flex items-baseline justify-between px-1 pb-2"
            >
              <span className="font-serif text-xl text-foreground">{category.label}</span>
              <span className="text-xs text-muted-foreground" aria-hidden="true">
                {treatments.length}
              </span>
            </h2>
            <ul className="border border-border bg-card">
              {treatments.map((treatment) => (
                <TreatmentRow
                  key={treatment.id}
                  item={byId.get(treatment.id)!}
                  selected={selectedIds.includes(treatment.id)}
                  onToggle={() => onToggle(treatment)}
                />
              ))}
            </ul>
          </section>
        ))
      )}

      {/* Summary bar: always in reach of the thumb once something is chosen */}
      <div
        className={cn(
          'fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur-sm transition-transform duration-200',
          selected.length > 0 ? 'translate-y-0' : 'translate-y-full',
        )}
        aria-hidden={selected.length === 0}
      >
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="min-w-0" aria-live="polite">
            <p className="truncate text-[13px] text-muted-foreground">
              {selected.length === 1
                ? selected[0].treatment.name
                : `${selected.length} tratamientos`}
            </p>
            <p className="text-[17px] font-bold tabular-nums text-foreground">
              {total.hasAnyPrice ? formatPrice(total.amount) : 'Precio a consultar'}
              {total.hasAnyPrice && total.partial && (
                <span className="ml-1 text-xs font-normal text-muted-foreground">
                  + a consultar
                </span>
              )}
            </p>
          </div>
          <Button
            type="button"
            size="lg"
            onClick={onContinue}
            disabled={selected.length === 0}
            tabIndex={selected.length === 0 ? -1 : undefined}
          >
            Elegir día
            <span aria-hidden="true">→</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
