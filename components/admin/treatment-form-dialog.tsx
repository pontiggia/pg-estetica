"use client"

import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { CATEGORIES, isTreatmentCategory } from "@/lib/catalog"
import type { TreatmentInput } from "@/lib/catalog-input"
import type { Treatment, TreatmentCategory } from "@/lib/types"
import { AdminDialog, DialogActions } from "./admin-dialog"
import { errorMessage } from "./error-message"
import { AffixInput, CHECK_FIELDS, Field, SwitchField, focusField } from "./form-field"
import { parseInteger, parseWholeNumber } from "./numbers"

type FieldErrors = Partial<Record<"name" | "price" | "sortOrder", string>>

/**
 * Form to add a treatment or edit one. Give it a new React `key` on every
 * opening: the fields start from `treatment` only when it mounts.
 */
export function TreatmentFormDialog({
  open,
  treatment,
  onClose,
  onSave,
}: {
  open: boolean
  /** The treatment to edit; null to add a new one */
  treatment: Treatment | null
  onClose: () => void
  onSave: (input: TreatmentInput & { name: string }) => Promise<void>
}) {
  const [name, setName] = useState(treatment?.name ?? "")
  const [category, setCategory] = useState<TreatmentCategory>(treatment?.category ?? "facial")
  const [description, setDescription] = useState(treatment?.description ?? "")
  const [priceText, setPriceText] = useState(
    treatment?.price == null ? "" : String(treatment.price),
  )
  const [priceNote, setPriceNote] = useState(treatment?.price_note ?? "")
  const [orderText, setOrderText] = useState(String(treatment?.sort_order ?? 0))
  const [isActive, setIsActive] = useState(treatment?.is_active ?? true)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const clearError = (field: keyof FieldErrors) =>
    setErrors((prev) => ({ ...prev, [field]: undefined }))

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const cleanName = name.trim()
    const price = priceText.trim() ? parseWholeNumber(priceText) : null
    const sortOrder = orderText.trim() ? parseInteger(orderText) : 0

    const found: FieldErrors = {}
    if (!cleanName) found.name = "Escribí el nombre del tratamiento."
    if (priceText.trim() && price === null) {
      found.price = "Escribí el precio solo con números, sin centavos. Por ejemplo: 65000."
    }
    if (sortOrder === null) found.sortOrder = "Tiene que ser un número entero. Por ejemplo: 10."
    setErrors(found)
    if (!cleanName || found.price || sortOrder === null) {
      setSaveError(CHECK_FIELDS)
      focusField(
        found.name ? "treatment-name" : found.price ? "treatment-price" : "treatment-order",
      )
      return
    }

    setSaving(true)
    setSaveError(null)
    try {
      await onSave({
        name: cleanName,
        category,
        description: description.trim() || null,
        price,
        price_note: priceNote.trim() || null,
        sort_order: sortOrder,
        is_active: isActive,
      })
      onClose()
    } catch (err) {
      setSaveError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminDialog
      open={open}
      onClose={onClose}
      locked={saving}
      title={treatment ? "Editar tratamiento" : "Nuevo tratamiento"}
      description="Estos datos se muestran en la página de inicio y al reservar un turno."
    >
      <form onSubmit={handleSubmit} noValidate className="grid gap-5">
        <Field id="treatment-name" label="Nombre" error={errors.name}>
          {(control) => (
            <Input
              {...control}
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                clearError("name")
              }}
              maxLength={120}
              required
              autoComplete="off"
            />
          )}
        </Field>

        <Field id="treatment-category" label="Categoría">
          {(control) => (
            <Select
              value={category}
              onValueChange={(value) => {
                if (isTreatmentCategory(value)) setCategory(value)
              }}
            >
              <SelectTrigger {...control}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>

        <Field
          id="treatment-description"
          label="Descripción"
          optional
          hint="Una o dos líneas: qué es y para quién."
        >
          {(control) => (
            <Textarea
              {...control}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={300}
              rows={2}
              className="min-h-[72px]"
            />
          )}
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="treatment-price"
            label="Precio"
            hint="En pesos. Dejalo vacío si es a consultar."
            error={errors.price}
          >
            {(control) => (
              <AffixInput
                {...control}
                prefix="$"
                inputMode="numeric"
                value={priceText}
                onChange={(e) => {
                  setPriceText(e.target.value)
                  clearError("price")
                }}
                autoComplete="off"
              />
            )}
          </Field>

          <Field
            id="treatment-price-note"
            label="Aclaración del precio"
            optional
            hint="Por ejemplo: Pack x8 sesiones."
          >
            {(control) => (
              <Input
                {...control}
                value={priceNote}
                onChange={(e) => setPriceNote(e.target.value)}
                maxLength={120}
                autoComplete="off"
              />
            )}
          </Field>
        </div>

        <Field
          id="treatment-order"
          label="Orden"
          hint="Dentro de su categoría, los números más bajos se muestran primero."
          error={errors.sortOrder}
        >
          {(control) => (
            <Input
              {...control}
              inputMode="numeric"
              value={orderText}
              onChange={(e) => {
                setOrderText(e.target.value)
                clearError("sortOrder")
              }}
              className="sm:max-w-32"
              autoComplete="off"
            />
          )}
        </Field>

        <SwitchField
          id="treatment-active"
          label="Activo"
          hint="Los tratamientos inactivos no se ofrecen para reservar."
          checked={isActive}
          onCheckedChange={setIsActive}
        />

        <DialogActions error={saveError}>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Guardando…" : "Guardar"}
          </Button>
        </DialogActions>
      </form>
    </AdminDialog>
  )
}
