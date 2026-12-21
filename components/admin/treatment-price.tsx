import { formatPrice } from "@/lib/catalog"
import { priceTreatment } from "@/lib/pricing"
import type { Promotion, Treatment } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Regular price struck through, followed by the promo price */
export function PriceChange({ listPrice, price }: { listPrice: number; price: number }) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      <span className="sr-only">Precio de lista:</span>
      <s className="text-sm text-muted-foreground">{formatPrice(listPrice)}</s>
      <span className="sr-only">Precio promo:</span>
      <span className="text-sm font-semibold text-blue-text">{formatPrice(price)}</span>
    </span>
  )
}

/**
 * Price of a treatment as the catalog shows it: the promo price when one of
 * `promotions` improves it, the regular price, or "A consultar".
 */
export function TreatmentPrice({
  treatment,
  promotions,
  className,
}: {
  treatment: Treatment
  promotions: Promotion[]
  className?: string
}) {
  const { listPrice, unitPrice, promotionId } = priceTreatment(treatment, promotions)
  const promo = promotionId ? promotions.find((p) => p.id === promotionId) : undefined

  if (listPrice === null || unitPrice === null) {
    return (
      <p className={cn("text-sm text-muted-foreground", className)}>
        {treatment.price_note ?? "A consultar"}
      </p>
    )
  }

  return (
    <div className={cn("space-y-0.5", className)}>
      {promo ? (
        <PriceChange listPrice={listPrice} price={unitPrice} />
      ) : (
        <p className="text-sm font-medium text-foreground">{formatPrice(listPrice)}</p>
      )}
      {treatment.price_note && (
        <p className="text-xs text-muted-foreground">{treatment.price_note}</p>
      )}
      {promo && <p className="text-xs text-blue-text">Promo: {promo.title}</p>}
    </div>
  )
}
