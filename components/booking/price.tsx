import { formatPrice } from '@/lib/catalog';
import type { TreatmentPrice } from '@/lib/pricing';
import { cn } from '@/lib/utils';

/**
 * Price of a treatment: the promo price with the regular one struck through,
 * the regular price, a note ("Pack x8 sesiones") or "A consultar".
 */
export function Price({
  price,
  note,
  align = 'right',
  className,
}: {
  price: TreatmentPrice;
  note?: string | null;
  align?: 'left' | 'right';
  className?: string;
}) {
  const onPromo =
    price.promotionId !== null &&
    price.unitPrice !== null &&
    price.listPrice !== null;

  return (
    <div
      className={cn(
        'flex shrink-0 flex-col',
        align === 'right' ? 'items-end text-right' : 'items-start',
        className,
      )}
    >
      {price.unitPrice === null ? (
        <span className="text-[13px] text-muted-foreground">
          {note ? note : 'A consultar'}
        </span>
      ) : (
        <>
          {onPromo && (
            <span className="text-xs text-muted-foreground line-through">
              <span className="sr-only">Precio habitual </span>
              {formatPrice(price.listPrice!)}
            </span>
          )}
          <span
            className={cn(
              'text-[15px] font-bold tabular-nums',
              onPromo ? 'text-blue-text' : 'text-foreground',
            )}
          >
            {onPromo && <span className="sr-only">Precio promo </span>}
            {formatPrice(price.unitPrice)}
          </span>
          {note && (
            <span className="text-xs text-muted-foreground">{note}</span>
          )}
        </>
      )}
    </div>
  );
}
