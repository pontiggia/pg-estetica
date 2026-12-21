import { formatPrice } from "@/lib/catalog"
import { promoAppliesTo, promoBadge, promoDatesLabel, promoPrice } from "@/lib/pricing"
import type { PromotionKind, Treatment } from "@/lib/types"
import { PriceChange } from "./treatment-price"

/** The promo as the form has it right now */
export interface PromoDraft {
  title: string
  description: string
  kind: PromotionKind
  /** null while what is typed is not a usable number */
  value: number | null
  applies_to_all: boolean
  treatment_ids: string[]
  starts_on: string | null
  ends_on: string | null
}

const EXAMPLES_SHOWN = 3

interface ReachedTreatment {
  id: string
  name: string
  listPrice: number
  price: number
}

/** Bookable treatments that get cheaper with the promo, in catalog order */
function reachedTreatments(
  draft: PromoDraft,
  value: number,
  treatments: Treatment[],
): ReachedTreatment[] {
  // promoAppliesTo takes a saved promo; the draft has no id or creation date yet
  const rule = { ...draft, value, id: "", created_at: "", is_active: true }
  return treatments.flatMap((t) => {
    if (!t.is_active || t.price === null || !promoAppliesTo(rule, t)) return []
    const price = promoPrice(rule, t.price)
    return price < t.price ? [{ id: t.id, name: t.name, listPrice: t.price, price }] : []
  })
}

/**
 * How patients will see the promo being written, and what it does to the
 * price of the first treatments it reaches.
 */
export function PromoPreview({
  draft,
  treatments,
}: {
  draft: PromoDraft
  treatments: Treatment[]
}) {
  const { value } = draft
  const dates = promoDatesLabel(draft)
  const reached = value === null ? [] : reachedTreatments(draft, value, treatments)
  const rest = reached.length - EXAMPLES_SHOWN

  return (
    <section
      aria-labelledby="promo-preview-heading"
      className="space-y-4 rounded-lg border bg-cream p-4"
    >
      <h3 id="promo-preview-heading" className="eyebrow">
        Así la ven tus pacientes
      </h3>

      <div className="rounded-lg border bg-card p-4">
        <p className="eyebrow">Promoción</p>
        <p className="mt-2 break-words font-serif text-xl leading-snug text-foreground">
          {draft.title.trim() || <span className="text-muted-foreground">Título de la promo</span>}
        </p>
        {draft.description.trim() && (
          <p className="mt-1.5 break-words text-sm leading-relaxed text-muted-foreground">
            {draft.description.trim()}
          </p>
        )}
        {(value !== null || dates) && (
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {value !== null && (
              <span className="rounded-full bg-blue-pale px-3 py-1 text-sm font-semibold text-foreground">
                {promoBadge({ kind: draft.kind, value }, formatPrice)}
              </span>
            )}
            {dates && <span className="text-xs text-muted-foreground">{dates}</span>}
          </p>
        )}
      </div>

      {value === null ? (
        <p className="text-sm text-muted-foreground">
          Completá el valor para ver cómo quedan los precios.
        </p>
      ) : reached.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Con estos datos la promo no cambia el precio de ningún tratamiento.
        </p>
      ) : (
        <div>
          <ul className="divide-y text-sm">
            {reached.slice(0, EXAMPLES_SHOWN).map((t) => (
              <li
                key={t.id}
                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2"
              >
                <span className="min-w-0 text-foreground">{t.name}</span>
                <PriceChange listPrice={t.listPrice} price={t.price} />
              </li>
            ))}
          </ul>
          {rest > 0 && (
            <p className="mt-1 text-xs text-muted-foreground">
              y {rest === 1 ? "1 tratamiento más" : `${rest} tratamientos más`}
            </p>
          )}
        </div>
      )}
    </section>
  )
}
