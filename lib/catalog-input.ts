// Validation of what the admin forms send. Used by the API routes.
import { isTreatmentCategory } from "./catalog.ts"
import type { PromotionKind } from "./types.ts"

type Result<T> = { ok: true; value: T } | { ok: false; error: string }

const DATE = /^\d{4}-\d{2}-\d{2}$/
const PROMO_KINDS: PromotionKind[] = ["fixed_price", "percent", "amount"]
const MAX_PRICE = 100_000_000

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.replace(/\s+/g, " ").trim()
  return trimmed ? trimmed.slice(0, max) : null
}

function wholeNumber(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isInteger(value)) return null
  return value
}

function realDate(value: unknown): string | null {
  if (typeof value !== "string" || !DATE.test(value)) return null
  const parsed = new Date(`${value}T12:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
    ? value
    : null
}

export interface TreatmentInput {
  name?: string
  is_active?: boolean
  category?: string
  description?: string | null
  price?: number | null
  price_note?: string | null
  sort_order?: number
}

/**
 * Reads the treatment fields present in `body`. With `requireName` (creating)
 * the name is mandatory; otherwise only the fields sent are returned.
 */
export function parseTreatmentInput(
  body: Record<string, unknown>,
  requireName: boolean,
): Result<TreatmentInput> {
  const out: TreatmentInput = {}

  if (body.name !== undefined || requireName) {
    const name = text(body.name, 120)
    if (!name) return { ok: false, error: "El nombre es obligatorio" }
    out.name = name
  }
  if (body.is_active !== undefined) {
    if (typeof body.is_active !== "boolean") return { ok: false, error: "Estado inválido" }
    out.is_active = body.is_active
  }
  if (body.category !== undefined) {
    if (!isTreatmentCategory(body.category)) return { ok: false, error: "Categoría inválida" }
    out.category = body.category
  }
  if (body.description !== undefined) out.description = text(body.description, 300)
  if (body.price_note !== undefined) out.price_note = text(body.price_note, 120)
  if (body.price !== undefined) {
    if (body.price === null) {
      out.price = null
    } else {
      const price = wholeNumber(body.price)
      if (price === null || price < 0 || price > MAX_PRICE) {
        return { ok: false, error: "El precio tiene que ser un número sin decimales" }
      }
      out.price = price
    }
  }
  if (body.sort_order !== undefined) {
    const order = wholeNumber(body.sort_order)
    if (order === null) return { ok: false, error: "Orden inválido" }
    out.sort_order = order
  }

  return { ok: true, value: out }
}

export interface PromotionInput {
  title: string
  description: string | null
  kind: PromotionKind
  value: number
  applies_to_all: boolean
  starts_on: string | null
  ends_on: string | null
  is_active: boolean
  is_featured: boolean
  treatment_ids: string[]
}

/** Reads a whole promotion (the admin form always sends every field) */
export function parsePromotionInput(body: Record<string, unknown>): Result<PromotionInput> {
  const title = text(body.title, 80)
  if (!title) return { ok: false, error: "El título es obligatorio" }

  const kind = body.kind as PromotionKind
  if (!PROMO_KINDS.includes(kind)) return { ok: false, error: "Tipo de promo inválido" }

  const value = wholeNumber(body.value)
  if (value === null || value <= 0 || value > MAX_PRICE) {
    return { ok: false, error: "El valor tiene que ser un número mayor a cero, sin decimales" }
  }
  if (kind === "percent" && value > 100) {
    return { ok: false, error: "El porcentaje no puede ser mayor a 100" }
  }

  let starts_on: string | null = null
  let ends_on: string | null = null
  if (body.starts_on) {
    starts_on = realDate(body.starts_on)
    if (!starts_on) return { ok: false, error: "La fecha de inicio no es válida" }
  }
  if (body.ends_on) {
    ends_on = realDate(body.ends_on)
    if (!ends_on) return { ok: false, error: "La fecha de fin no es válida" }
  }
  if (starts_on && ends_on && ends_on < starts_on) {
    return { ok: false, error: "La fecha de fin no puede ser anterior a la de inicio" }
  }

  const applies_to_all = body.applies_to_all !== false
  const ids = Array.isArray(body.treatment_ids) ? body.treatment_ids : []
  if (!ids.every((id): id is string => typeof id === "string")) {
    return { ok: false, error: "Tratamientos inválidos" }
  }
  const treatment_ids = applies_to_all ? [] : [...new Set(ids)]
  if (!applies_to_all && treatment_ids.length === 0) {
    return { ok: false, error: "Elegí al menos un tratamiento para la promo" }
  }

  return {
    ok: true,
    value: {
      title,
      description: text(body.description, 400),
      kind,
      value,
      applies_to_all,
      starts_on,
      ends_on,
      is_active: body.is_active !== false,
      is_featured: body.is_featured !== false,
      treatment_ids,
    },
  }
}
