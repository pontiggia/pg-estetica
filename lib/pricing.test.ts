import { test } from "node:test"
import assert from "node:assert/strict"
import {
  priceTreatment,
  promoAppliesTo,
  promoDatesLabel,
  promoPrice,
  promoStatus,
  promoValidOn,
  promoVisibleOn,
} from "./pricing.ts"
import type { Promotion } from "./types.ts"

const facial = { id: "t-facial", price: 70000, category: "facial" as const }
const pack = { id: "t-pack", price: 370000, category: "packs" as const }
const diagnostico = { id: "t-diag", price: 20000, category: "otros" as const }
const sinPrecio = { id: "t-otro", price: null, category: "otros" as const }

function promo(overrides: Partial<Promotion> = {}): Promotion {
  return {
    id: "p1",
    title: "Promo",
    description: null,
    kind: "fixed_price",
    value: 60000,
    applies_to_all: true,
    starts_on: "2026-12-16",
    ends_on: "2026-12-23",
    is_active: true,
    is_featured: true,
    treatment_ids: [],
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    ...overrides,
  }
}

test("a promo is valid only for appointments inside its dates", () => {
  const navidad = promo()
  assert.equal(promoValidOn(navidad, "2026-12-15"), false)
  assert.equal(promoValidOn(navidad, "2026-12-16"), true)
  assert.equal(promoValidOn(navidad, "2026-12-23"), true)
  assert.equal(promoValidOn(navidad, "2026-12-24"), false)
  assert.equal(promoValidOn(promo({ starts_on: null, ends_on: null }), "2030-01-01"), true)
  assert.equal(promoValidOn(promo({ is_active: false }), "2026-12-20"), false)
})

test("a promo is advertised until its last day", () => {
  assert.equal(promoVisibleOn(promo(), "2026-12-01"), true)
  assert.equal(promoVisibleOn(promo(), "2026-12-23"), true)
  assert.equal(promoVisibleOn(promo(), "2026-12-24"), false)
  assert.equal(promoVisibleOn(promo({ is_active: false }), "2026-12-20"), false)
})

test("'all treatments' leaves out packs and treatments without a price", () => {
  const navidad = promo()
  assert.equal(promoAppliesTo(navidad, facial), true)
  assert.equal(promoAppliesTo(navidad, pack), false)
  assert.equal(promoAppliesTo(navidad, sinPrecio), false)
})

test("a promo for chosen treatments reaches only those, packs included", () => {
  const elegidos = promo({ applies_to_all: false, treatment_ids: ["t-pack"] })
  assert.equal(promoAppliesTo(elegidos, pack), true)
  assert.equal(promoAppliesTo(elegidos, facial), false)
})

test("each kind of promo gives its price", () => {
  assert.equal(promoPrice({ kind: "fixed_price", value: 60000 }, 70000), 60000)
  assert.equal(promoPrice({ kind: "percent", value: 20 }, 70000), 56000)
  assert.equal(promoPrice({ kind: "percent", value: 15 }, 64999), 55249)
  assert.equal(promoPrice({ kind: "amount", value: 10000 }, 70000), 60000)
  assert.equal(promoPrice({ kind: "amount", value: 90000 }, 70000), 0)
})

test("the promo price is used on a valid date, the regular price otherwise", () => {
  const navidad = promo()
  assert.deepEqual(priceTreatment(facial, [navidad], "2026-12-18"), {
    listPrice: 70000,
    unitPrice: 60000,
    promotionId: "p1",
  })
  assert.deepEqual(priceTreatment(facial, [navidad], "2026-12-28"), {
    listPrice: 70000,
    unitPrice: 70000,
    promotionId: null,
  })
})

test("a promo never makes a treatment more expensive", () => {
  // "Everything at $60.000" must not raise the $20.000 first visit
  assert.deepEqual(priceTreatment(diagnostico, [promo()], "2026-12-18"), {
    listPrice: 20000,
    unitPrice: 20000,
    promotionId: null,
  })
})

test("a treatment without a price stays without one", () => {
  assert.deepEqual(priceTreatment(sinPrecio, [promo()], "2026-12-18"), {
    listPrice: null,
    unitPrice: null,
    promotionId: null,
  })
})

test("the cheapest promo wins and the oldest breaks a tie", () => {
  const fixed = promo({ id: "fixed", value: 60000 })
  const half = promo({ id: "half", kind: "percent", value: 50 })
  assert.equal(priceTreatment(facial, [fixed, half], "2026-12-18").promotionId, "half")

  const older = promo({ id: "older", created_at: "2026-11-01T00:00:00Z" })
  const newer = promo({ id: "newer", created_at: "2026-12-01T00:00:00Z" })
  assert.equal(priceTreatment(facial, [newer, older], "2026-12-18").promotionId, "older")
})

test("without a date every promo passed in counts (catalog view)", () => {
  assert.equal(priceTreatment(facial, [promo()]).unitPrice, 60000)
  assert.equal(priceTreatment(facial, [promo({ is_active: false })]).unitPrice, 70000)
})

test("dates read naturally", () => {
  assert.equal(promoDatesLabel(promo()), "Para turnos del 16 al 23 de diciembre")
  assert.equal(
    promoDatesLabel(promo({ starts_on: "2026-12-28", ends_on: "2027-01-05" })),
    "Para turnos del 28 de diciembre al 5 de enero",
  )
  assert.equal(promoDatesLabel(promo({ starts_on: null })), "Para turnos hasta el 23 de diciembre")
  assert.equal(promoDatesLabel(promo({ ends_on: null })), "Para turnos desde el 16 de diciembre")
  assert.equal(
    promoDatesLabel(promo({ starts_on: "2026-12-24", ends_on: "2026-12-24" })),
    "Solo para turnos del 24 de diciembre",
  )
  assert.equal(promoDatesLabel(promo({ starts_on: null, ends_on: null })), null)
})

test("status for the admin list", () => {
  assert.equal(promoStatus(promo(), "2026-12-20"), "active")
  assert.equal(promoStatus(promo(), "2026-12-10"), "scheduled")
  assert.equal(promoStatus(promo(), "2026-12-24"), "ended")
  assert.equal(promoStatus(promo({ is_active: false }), "2026-12-20"), "off")
})
