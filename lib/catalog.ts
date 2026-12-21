import type { Treatment, TreatmentCategory } from "./types.ts"

export const CATEGORIES: { id: TreatmentCategory; label: string; short: string }[] = [
  { id: "facial", label: "Tratamientos faciales", short: "Faciales" },
  { id: "corporal", label: "Tratamientos corporales", short: "Corporales" },
  { id: "packs", label: "Packs y planes", short: "Packs" },
  { id: "otros", label: "Otros", short: "Otros" },
]

export function categoryLabel(id: TreatmentCategory): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? id
}

export function isTreatmentCategory(value: unknown): value is TreatmentCategory {
  return CATEGORIES.some((c) => c.id === value)
}

/** Catalog order: Paula's own order first, then by name */
export function compareTreatments(a: Treatment, b: Treatment): number {
  return a.sort_order - b.sort_order || a.name.localeCompare(b.name, "es")
}

/** Treatments grouped by category, in catalog order; empty groups are left out */
export function groupByCategory<T extends Treatment>(
  treatments: T[],
): { category: (typeof CATEGORIES)[number]; treatments: T[] }[] {
  return CATEGORIES.map((category) => ({
    category,
    treatments: treatments
      .filter((t) => t.category === category.id)
      .sort(compareTreatments),
  })).filter((group) => group.treatments.length > 0)
}

const pesos = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
})

/** 65000 -> "$ 65.000" */
export function formatPrice(amount: number): string {
  return pesos.format(amount)
}
