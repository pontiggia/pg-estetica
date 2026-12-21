import { test } from "node:test"
import assert from "node:assert/strict"
import { cleanTemplateParam, describeGraphError } from "./whatsapp.ts"

test("template variables lose line breaks, tabs and runs of spaces", () => {
  assert.equal(cleanTemplateParam("Spa de Espalda            $64000"), "Spa de Espalda $64000")
  assert.equal(cleanTemplateParam("Limpieza\nfacial\tprofunda "), "Limpieza facial profunda")
})

test("an empty variable is never sent (WhatsApp rejects it)", () => {
  assert.equal(cleanTemplateParam(""), "—")
  assert.equal(cleanTemplateParam("   "), "—")
})

test("Meta errors become one readable line", () => {
  const body = JSON.stringify({
    error: { message: "Unsupported post request.", code: 100, error_subcode: 33 },
  })
  assert.equal(describeGraphError(400, body), "Meta 400 (100/33): Unsupported post request.")
  assert.equal(describeGraphError(502, "Bad gateway"), "Meta 502: Bad gateway")
})

test("the detailed reason wins over the generic message", () => {
  const body = JSON.stringify({
    error: {
      message: "(#131042) Business eligibility payment issue",
      code: 131042,
      error_data: { details: "Falta un método de pago válido" },
    },
  })
  assert.equal(describeGraphError(400, body), "Meta 400 (131042): Falta un método de pago válido")
})
