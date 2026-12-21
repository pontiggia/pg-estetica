"use client"

import { useMemo, useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { formatPrice, groupByCategory } from "@/lib/catalog"
import type { PromotionInput } from "@/lib/catalog-input"
import type { Promotion, PromotionKind, Treatment } from "@/lib/types"
import { AdminDialog, DialogActions } from "./admin-dialog"
import { errorMessage } from "./error-message"
import {
  AffixInput,
  CHECK_FIELDS,
  Field,
  RadioTiles,
  SwitchField,
  focusField,
} from "./form-field"
import { parseWholeNumber } from "./numbers"
import { PromoPreview } from "./promo-preview"

const KINDS: {
  value: PromotionKind
  title: string
  hint: string
  valueLabel: string
  prefix?: string
  suffix?: string
}[] = [
  {
    value: "fixed_price",
    title: "Precio promo",
    hint: "Cada tratamiento incluido queda a este precio",
    valueLabel: "Precio promo",
    prefix: "$",
  },
  {
    value: "percent",
    title: "Porcentaje",
    hint: "Un porcentaje menos sobre el precio de lista",
    valueLabel: "Porcentaje de descuento",
    suffix: "%",
  },
  {
    value: "amount",
    title: "Monto fijo",
    hint: "Pesos de descuento",
    valueLabel: "Monto del descuento",
    prefix: "$",
  },
]

type Scope = "all" | "some"

const SCOPES: { value: Scope; title: string }[] = [
  { value: "all", title: "Todos los tratamientos (menos packs)" },
  { value: "some", title: "Elegir tratamientos" },
]

type FieldErrors = Partial<Record<"title" | "value" | "treatments", string>>

const TREATMENT_LIST_ID = "promo-treatments"

/** Checklist of the treatments a promo can be limited to, by category */
function TreatmentChecklist({
  treatments,
  selectedIds,
  onToggle,
  error,
}: {
  treatments: Treatment[]
  selectedIds: string[]
  onToggle: (id: string, selected: boolean) => void
  error: string | undefined
}) {
  const groups = useMemo(() => groupByCategory(treatments), [treatments])

  return (
    <div
      id={TREATMENT_LIST_ID}
      tabIndex={-1}
      role="group"
      aria-label="Tratamientos de la promo"
      className="space-y-4"
    >
      {groups.length === 0 && (
        <p className="text-sm text-muted-foreground">No hay tratamientos activos para elegir.</p>
      )}
      {groups.map(({ category, treatments: items }) => (
        <div key={category.id}>
          <p className="eyebrow">{category.short}</p>
          <ul className="mt-2 divide-y rounded-md border">
            {items.map((treatment) => {
              const id = `promo-treatment-${treatment.id}`
              return (
                <li key={treatment.id}>
                  <label
                    htmlFor={id}
                    className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2"
                  >
                    <Checkbox
                      id={id}
                      checked={selectedIds.includes(treatment.id)}
                      onCheckedChange={(checked) => onToggle(treatment.id, checked === true)}
                    />
                    <span className="min-w-0 flex-1 text-sm text-foreground">
                      {treatment.name}
                      {!treatment.is_active && (
                        <span className="text-muted-foreground"> · Inactivo</span>
                      )}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {treatment.price === null ? "Sin precio" : formatPrice(treatment.price)}
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
      {error ? (
        <p role="alert" className="text-xs leading-relaxed text-destructive">
          {error}
        </p>
      ) : (
        <p className="text-xs leading-relaxed text-muted-foreground">
          {selectedIds.length === 1 ? "1 elegido" : `${selectedIds.length} elegidos`}. A los
          tratamientos sin precio la promo no les cambia nada.
        </p>
      )}
    </div>
  )
}

/**
 * Form to create a promo or edit one, with a preview of what patients will
 * see. Give it a new React `key` on every opening: the fields start from
 * `promo` only when it mounts.
 */
export function PromoFormDialog({
  open,
  promo,
  treatments,
  onClose,
  onSave,
}: {
  open: boolean
  /** The promo to edit; null to create one */
  promo: Promotion | null
  /** Every treatment, active or not */
  treatments: Treatment[]
  onClose: () => void
  onSave: (input: PromotionInput) => Promise<void>
}) {
  const [title, setTitle] = useState(promo?.title ?? "")
  const [description, setDescription] = useState(promo?.description ?? "")
  const [kind, setKind] = useState<PromotionKind>(promo?.kind ?? "percent")
  const [valueText, setValueText] = useState(promo ? String(promo.value) : "")
  const [scope, setScope] = useState<Scope>(promo && !promo.applies_to_all ? "some" : "all")
  const [selectedIds, setSelectedIds] = useState<string[]>(promo?.treatment_ids ?? [])
  const [startsOn, setStartsOn] = useState(promo?.starts_on ?? "")
  const [endsOn, setEndsOn] = useState(promo?.ends_on ?? "")
  const [isFeatured, setIsFeatured] = useState(promo?.is_featured ?? true)
  const [isActive, setIsActive] = useState(promo?.is_active ?? true)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const kindOption = KINDS.find((k) => k.value === kind) ?? KINDS[0]
  const parsedValue = parseWholeNumber(valueText)
  const value = parsedValue !== null && parsedValue > 0 ? parsedValue : null
  const datesError =
    startsOn && endsOn && endsOn < startsOn
      ? "“Hasta” no puede ser anterior a “Desde”."
      : null

  // Active treatments, plus the inactive ones this promo already had
  const choosable = useMemo(() => {
    const saved = promo?.treatment_ids ?? []
    return treatments.filter((t) => t.is_active || saved.includes(t.id))
  }, [treatments, promo])

  const clearError = (field: keyof FieldErrors) =>
    setErrors((prev) => ({ ...prev, [field]: undefined }))

  const toggleTreatment = (id: string, selected: boolean) => {
    setSelectedIds((prev) => (selected ? [...prev, id] : prev.filter((other) => other !== id)))
    clearError("treatments")
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const cleanTitle = title.trim()
    const found: FieldErrors = {}
    if (!cleanTitle) found.title = "Escribí el título de la promo."
    if (value === null) {
      found.value = "Escribí un número mayor a cero, sin decimales."
    } else if (kind === "percent" && value > 100) {
      found.value = "El porcentaje no puede ser mayor a 100."
    }
    if (scope === "some" && selectedIds.length === 0) {
      found.treatments = "Elegí al menos un tratamiento."
    }
    setErrors(found)

    if (!cleanTitle || value === null || found.value || found.treatments || datesError) {
      setSaveError(CHECK_FIELDS)
      focusField(
        found.title
          ? "promo-title"
          : found.value
            ? "promo-value"
            : found.treatments
              ? TREATMENT_LIST_ID
              : "promo-ends",
      )
      return
    }

    setSaving(true)
    setSaveError(null)
    try {
      await onSave({
        title: cleanTitle,
        description: description.trim() || null,
        kind,
        value,
        applies_to_all: scope === "all",
        starts_on: startsOn || null,
        ends_on: endsOn || null,
        is_active: isActive,
        is_featured: isFeatured,
        treatment_ids: scope === "all" ? [] : selectedIds,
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
      wide
      title={promo ? "Editar promo" : "Nueva promo"}
      description="El precio promo se aplica a los turnos cuya fecha cae dentro de la vigencia."
    >
      <form onSubmit={handleSubmit} noValidate className="grid gap-6">
        <Field id="promo-title" label="Título" error={errors.title}>
          {(control) => (
            <Input
              {...control}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value)
                clearError("title")
              }}
              maxLength={80}
              required
              autoComplete="off"
            />
          )}
        </Field>

        <Field id="promo-description" label="Descripción" optional>
          {(control) => (
            <Textarea
              {...control}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={400}
              rows={3}
            />
          )}
        </Field>

        <RadioTiles
          legend="Tipo de promo"
          name="promo-kind"
          options={KINDS}
          value={kind}
          onChange={(next) => {
            setKind(next)
            clearError("value")
          }}
          className="sm:grid-cols-3"
        />

        <Field id="promo-value" label={kindOption.valueLabel} error={errors.value}>
          {(control) => (
            <AffixInput
              {...control}
              prefix={kindOption.prefix}
              suffix={kindOption.suffix}
              inputMode="numeric"
              value={valueText}
              onChange={(e) => {
                setValueText(e.target.value)
                clearError("value")
              }}
              required
              autoComplete="off"
              className="sm:max-w-48"
            />
          )}
        </Field>

        <div className="space-y-4">
          <RadioTiles
            legend="Aplica a"
            name="promo-scope"
            options={SCOPES}
            value={scope}
            onChange={(next) => {
              setScope(next)
              clearError("treatments")
            }}
            className="sm:grid-cols-2"
          />
          {scope === "some" && (
            <TreatmentChecklist
              treatments={choosable}
              selectedIds={selectedIds}
              onToggle={toggleTreatment}
              error={errors.treatments}
            />
          )}
        </div>

        <fieldset className="min-w-0">
          <legend className="text-sm font-medium leading-none">Vigencia</legend>
          <p id="promo-dates-hint" className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Son las fechas de los turnos a los que aplica. Dejá “Hasta” vacío para que no tenga
            fin.
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Field id="promo-starts" label="Desde">
              {(control) => (
                <Input
                  {...control}
                  type="date"
                  value={startsOn}
                  onChange={(e) => setStartsOn(e.target.value)}
                  aria-describedby="promo-dates-hint"
                  className="block min-w-0"
                />
              )}
            </Field>
            <Field id="promo-ends" label="Hasta" error={datesError}>
              {(control) => (
                <Input
                  {...control}
                  type="date"
                  value={endsOn}
                  min={startsOn || undefined}
                  onChange={(e) => setEndsOn(e.target.value)}
                  className="block min-w-0"
                />
              )}
            </Field>
          </div>
        </fieldset>

        <div className="space-y-5 border-t pt-6">
          <SwitchField
            id="promo-featured"
            label="Destacar en la página de inicio"
            hint="Si lo apagás, la promo se sigue aplicando al reservar, pero no se anuncia en el inicio."
            checked={isFeatured}
            onCheckedChange={setIsFeatured}
          />
          <SwitchField
            id="promo-active"
            label="Activa"
            hint="Apagala para pausar la promo sin borrarla."
            checked={isActive}
            onCheckedChange={setIsActive}
          />
        </div>

        <PromoPreview
          draft={{
            title,
            description,
            kind,
            value: value !== null && !(kind === "percent" && value > 100) ? value : null,
            applies_to_all: scope === "all",
            treatment_ids: scope === "all" ? [] : selectedIds,
            starts_on: startsOn || null,
            ends_on: endsOn || null,
          }}
          treatments={treatments}
        />

        <DialogActions error={saveError}>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Guardando…" : "Guardar promo"}
          </Button>
        </DialogActions>
      </form>
    </AdminDialog>
  )
}
