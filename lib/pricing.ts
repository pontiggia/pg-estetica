// Promo prices. The database applies the same rules when a treatment is
// booked (treatment_price_on in scripts/009); keep both in step.
import type { Promotion, Treatment } from "./types.ts"

type PricedTreatment = Pick<Treatment, "id" | "price" | "category">
type PromoRule = Pick<
  Promotion,
  | "id"
  | "kind"
  | "value"
  | "applies_to_all"
  | "starts_on"
  | "ends_on"
  | "is_active"
  | "treatment_ids"
  | "created_at"
>

export interface TreatmentPrice {
  /** Regular price, null when the treatment has none ("a consultar") */
  listPrice: number | null
  /** What the patient pays: the regular price or the promo price */
  unitPrice: number | null
  /** The promo that gives unitPrice, when it is lower than listPrice */
  promotionId: string | null
}

/** Is the promo valid for an appointment on `date` (yyyy-MM-dd)? */
export function promoValidOn(promo: PromoRule, date: string): boolean {
  if (!promo.is_active) return false
  if (promo.starts_on && date < promo.starts_on) return false
  if (promo.ends_on && date > promo.ends_on) return false
  return true
}

/** Should the promo still be advertised today? (not ended, not switched off) */
export function promoVisibleOn(
  promo: Pick<Promotion, "is_active" | "ends_on">,
  today: string,
): boolean {
  return promo.is_active && (!promo.ends_on || promo.ends_on >= today)
}

/** Does the promo reach this treatment? "All" leaves packs out. */
export function promoAppliesTo(promo: PromoRule, treatment: PricedTreatment): boolean {
  if (treatment.price === null) return false
  if (promo.applies_to_all) return treatment.category !== "packs"
  return promo.treatment_ids.includes(treatment.id)
}

/** Price of a treatment under a promo, ignoring dates */
export function promoPrice(promo: Pick<Promotion, "kind" | "value">, listPrice: number): number {
  switch (promo.kind) {
    case "fixed_price":
      return promo.value
    case "percent":
      return Math.round((listPrice * (100 - promo.value)) / 100)
    case "amount":
      return Math.max(listPrice - promo.value, 0)
  }
}

/**
 * Best price of a treatment. With a date, only promos valid for an appointment
 * on that date count; without one (browsing the catalog before picking a day),
 * every promo in `promos` counts, so pass only the ones worth advertising.
 * A promo is used only when it is cheaper than the regular price; the
 * cheapest wins and the oldest breaks ties.
 */
export function priceTreatment(
  treatment: PricedTreatment,
  promos: PromoRule[],
  date?: string | null,
): TreatmentPrice {
  const listPrice = treatment.price
  if (listPrice === null) return { listPrice: null, unitPrice: null, promotionId: null }

  let best: { price: number; promo: PromoRule } | null = null
  for (const promo of promos) {
    if (date ? !promoValidOn(promo, date) : !promo.is_active) continue
    if (!promoAppliesTo(promo, treatment)) continue
    const price = promoPrice(promo, listPrice)
    if (price >= listPrice) continue
    if (
      !best ||
      price < best.price ||
      (price === best.price && promo.created_at < best.promo.created_at) ||
      (price === best.price && promo.created_at === best.promo.created_at && promo.id < best.promo.id)
    ) {
      best = { price, promo }
    }
  }

  return best
    ? { listPrice, unitPrice: best.price, promotionId: best.promo.id }
    : { listPrice, unitPrice: listPrice, promotionId: null }
}

/** "-20%", "-$ 10.000" or "$ 60.000": the short label of a promo */
export function promoBadge(
  promo: Pick<Promotion, "kind" | "value">,
  formatPrice: (n: number) => string,
): string {
  if (promo.kind === "percent") return `-${promo.value}%`
  if (promo.kind === "amount") return `-${formatPrice(promo.value)}`
  return formatPrice(promo.value)
}

const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
]

function dayMonth(date: string): { day: number; month: string } {
  const [, m, d] = date.split("-").map(Number)
  return { day: d, month: MONTHS[m - 1] }
}

/** "Para turnos del 16 al 23 de diciembre", or null when there are no dates */
export function promoDatesLabel(promo: Pick<Promotion, "starts_on" | "ends_on">): string | null {
  const { starts_on, ends_on } = promo
  if (!starts_on && !ends_on) return null
  if (starts_on && ends_on) {
    const a = dayMonth(starts_on)
    const b = dayMonth(ends_on)
    if (starts_on === ends_on) return `Solo para turnos del ${a.day} de ${a.month}`
    return a.month === b.month
      ? `Para turnos del ${a.day} al ${b.day} de ${b.month}`
      : `Para turnos del ${a.day} de ${a.month} al ${b.day} de ${b.month}`
  }
  if (ends_on) {
    const b = dayMonth(ends_on)
    return `Para turnos hasta el ${b.day} de ${b.month}`
  }
  const a = dayMonth(starts_on!)
  return `Para turnos desde el ${a.day} de ${a.month}`
}

export type PromoStatus = "active" | "scheduled" | "ended" | "off"

/** Where a promo stands today, for the admin list */
export function promoStatus(
  promo: Pick<Promotion, "is_active" | "starts_on" | "ends_on">,
  today: string,
): PromoStatus {
  if (!promo.is_active) return "off"
  if (promo.ends_on && promo.ends_on < today) return "ended"
  if (promo.starts_on && promo.starts_on > today) return "scheduled"
  return "active"
}
