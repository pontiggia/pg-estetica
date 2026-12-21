import { test } from "node:test"
import assert from "node:assert/strict"
import { parsePromotionInput, parseTreatmentInput } from "./catalog-input.ts"

const promo = {
  title: " Promo  Navidad ",
  description: "",
  kind: "fixed_price",
  value: 60000,
  applies_to_all: true,
  starts_on: "2026-12-16",
  ends_on: "2026-12-23",
  is_active: true,
  is_featured: true,
  treatment_ids: [],
}

test("a complete promo is accepted and tidied", () => {
  const result = parsePromotionInput(promo)
  assert.equal(result.ok, true)
  if (!result.ok) return
  assert.equal(result.value.title, "Promo Navidad")
  assert.equal(result.value.description, null)
})

test("a promo needs a title, a kind and a positive whole value", () => {
  assert.equal(parsePromotionInput({ ...promo, title: "  " }).ok, false)
  assert.equal(parsePromotionInput({ ...promo, kind: "gratis" }).ok, false)
  assert.equal(parsePromotionInput({ ...promo, value: 0 }).ok, false)
  assert.equal(parsePromotionInput({ ...promo, value: 10.5 }).ok, false)
  assert.equal(parsePromotionInput({ ...promo, value: "60000" }).ok, false)
})

test("a percentage cannot be over 100", () => {
  assert.equal(parsePromotionInput({ ...promo, kind: "percent", value: 101 }).ok, false)
  assert.equal(parsePromotionInput({ ...promo, kind: "percent", value: 100 }).ok, true)
})

test("dates must exist and be in order; empty means no limit", () => {
  assert.equal(parsePromotionInput({ ...promo, ends_on: "2026-12-10" }).ok, false)
  assert.equal(parsePromotionInput({ ...promo, starts_on: "2026-02-30" }).ok, false)
  const open = parsePromotionInput({ ...promo, starts_on: "", ends_on: null })
  assert.equal(open.ok && open.value.starts_on, null)
  assert.equal(open.ok && open.value.ends_on, null)
})

test("a promo for chosen treatments needs at least one", () => {
  assert.equal(parsePromotionInput({ ...promo, applies_to_all: false }).ok, false)
  const chosen = parsePromotionInput({
    ...promo,
    applies_to_all: false,
    treatment_ids: ["a", "a", "b"],
  })
  assert.deepEqual(chosen.ok && chosen.value.treatment_ids, ["a", "b"])
})

test("'all treatments' ignores any list sent along", () => {
  const all = parsePromotionInput({ ...promo, treatment_ids: ["a"] })
  assert.deepEqual(all.ok && all.value.treatment_ids, [])
})

test("creating a treatment needs a name; editing takes only what is sent", () => {
  assert.equal(parseTreatmentInput({}, true).ok, false)
  assert.deepEqual(parseTreatmentInput({ is_active: false }, false), {
    ok: true,
    value: { is_active: false },
  })
})

test("treatment price is whole pesos or empty", () => {
  assert.equal(parseTreatmentInput({ price: 65000.5 }, false).ok, false)
  assert.equal(parseTreatmentInput({ price: -1 }, false).ok, false)
  assert.deepEqual(parseTreatmentInput({ price: null }, false), { ok: true, value: { price: null } })
  assert.deepEqual(parseTreatmentInput({ price: 65000 }, false), {
    ok: true,
    value: { price: 65000 },
  })
})

test("treatment category must be a known one", () => {
  assert.equal(parseTreatmentInput({ category: "capilar" }, false).ok, false)
  assert.equal(parseTreatmentInput({ category: "corporal" }, false).ok, true)
})
