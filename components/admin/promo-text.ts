import type { PromoStatus } from "@/lib/pricing"
import type { Promotion, Treatment } from "@/lib/types"

const NAMES_SHOWN = 3

/** Which treatments a promo reaches, in a line: names, then "+N más" */
export function promoScopeText(
  promo: Pick<Promotion, "applies_to_all" | "treatment_ids">,
  treatments: Treatment[],
): string {
  if (promo.applies_to_all) return "Todos los tratamientos (menos packs)"
  const names = treatments.filter((t) => promo.treatment_ids.includes(t.id)).map((t) => t.name)
  if (names.length === 0) return "Ningún tratamiento elegido"
  const rest = names.length - NAMES_SHOWN
  return rest > 0
    ? `${names.slice(0, NAMES_SHOWN).join(", ")} +${rest} más`
    : names.join(", ")
}

/** Order of the admin list and how each status is named and coloured */
export const PROMO_STATUSES: Record<
  PromoStatus,
  { rank: number; label: string; badge: string; dot: string }
> = {
  active: {
    rank: 0,
    label: "Activa",
    badge: "border-success/30 bg-success/10",
    dot: "bg-success",
  },
  scheduled: {
    rank: 1,
    label: "Programada",
    badge: "border-blue/60 bg-blue-pale",
    dot: "bg-brand",
  },
  ended: {
    rank: 2,
    label: "Finalizada",
    badge: "border-sand-deep/25 bg-sand",
    dot: "bg-sand-deep",
  },
  off: {
    rank: 3,
    label: "Pausada",
    badge: "border-input bg-card",
    dot: "bg-muted-foreground",
  },
}
