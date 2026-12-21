"use client"

import { useMemo } from "react"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { AdminLayout } from "@/components/admin-layout"
import { ConfirmDialog } from "@/components/admin/admin-dialog"
import { ErrorNote, touchTarget } from "@/components/admin/form-field"
import { EmptyState, LoadError, PageIntro, PageLoading } from "@/components/admin/page-parts"
import { TreatmentFormDialog } from "@/components/admin/treatment-form-dialog"
import { TreatmentPrice } from "@/components/admin/treatment-price"
import { useDialogTarget } from "@/components/admin/use-dialog-target"
import { useSwitchToggle } from "@/components/admin/use-switch-toggle"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { usePromotions, useTreatments } from "@/hooks/use-api"
import { todayInArgentina } from "@/lib/availability"
import { groupByCategory } from "@/lib/catalog"
import { promoStatus } from "@/lib/pricing"
import type { Promotion, Treatment } from "@/lib/types"
import { cn } from "@/lib/utils"

/** "1 tratamiento", "3 tratamientos" */
function count(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? "" : "s"}`
}

function TreatmentRow({
  treatment,
  promotions,
  active,
  toggling,
  onToggle,
  onEdit,
  onDelete,
}: {
  treatment: Treatment
  promotions: Promotion[]
  active: boolean
  toggling: boolean
  onToggle: (active: boolean) => void
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <li className="flex items-start gap-3 py-3.5 pl-4 pr-2">
      <Switch
        checked={active}
        disabled={toggling}
        onCheckedChange={onToggle}
        aria-label={`${treatment.name}: activo`}
        className={cn(touchTarget, "mt-0.5")}
      />

      <div className="min-w-0 flex-1 sm:flex sm:items-start sm:gap-6">
        <div className="min-w-0 flex-1">
          <p className={cn("text-sm font-medium", !active && "text-muted-foreground")}>
            {treatment.name}
            {!active && <span className="font-normal"> · Inactivo</span>}
          </p>
          {treatment.description && (
            <p className="mt-0.5 truncate text-sm text-muted-foreground">
              {treatment.description}
            </p>
          )}
        </div>
        <TreatmentPrice
          treatment={treatment}
          promotions={promotions}
          className="mt-1.5 shrink-0 sm:mt-0 sm:max-w-56 sm:text-right"
        />
      </div>

      <div className="flex shrink-0">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-muted-foreground"
          onClick={onEdit}
        >
          <Pencil aria-hidden="true" />
          <span className="sr-only">Editar {treatment.name}</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          onClick={onDelete}
        >
          <Trash2 aria-hidden="true" />
          <span className="sr-only">Eliminar {treatment.name}</span>
        </Button>
      </div>
    </li>
  )
}

export default function TratamientosPage() {
  const {
    treatments,
    activeTreatments,
    loading,
    error,
    addTreatment,
    updateTreatment,
    deleteTreatment,
  } = useTreatments()
  const { promotions } = usePromotions()

  const form = useDialogTarget<Treatment | null>()
  const removal = useDialogTarget<Treatment>()
  const removing = removal.target
  const activeSwitch = useSwitchToggle((id, value) => updateTreatment(id, { is_active: value }))

  const groups = groupByCategory(treatments)

  // Promos worth showing next to a price: running now or about to start
  const visiblePromos = useMemo(() => {
    const today = todayInArgentina()
    return promotions.filter((p) => {
      const status = promoStatus(p, today)
      return status === "active" || status === "scheduled"
    })
  }, [promotions])

  if (loading) {
    return (
      <AdminLayout>
        <PageLoading />
      </AdminLayout>
    )
  }

  const newButton = (label: string) => (
    <Button type="button" onClick={() => form.show(null)}>
      <Plus aria-hidden="true" />
      {label}
    </Button>
  )

  return (
    <AdminLayout>
      <div className="mx-auto max-w-4xl space-y-8">
        <PageIntro action={newButton("Nuevo tratamiento")}>
          {treatments.length > 0 &&
            `${count(treatments.length, "tratamiento")}, ${count(activeTreatments.length, "activo")}. `}
          El nombre, la descripción y el precio se muestran en la página de inicio y al reservar.
        </PageIntro>

        {error && <LoadError what="los tratamientos" detail={error} />}
        {activeSwitch.error && (
          <ErrorNote className="sticky top-20 z-10 bg-card">{activeSwitch.error}</ErrorNote>
        )}

        {!error && treatments.length === 0 && (
          <EmptyState
            eyebrow="Catálogo"
            title="Todavía no hay tratamientos"
            action={newButton("Agregar el primero")}
          >
            Cargá los tratamientos que ofrecés para que tus pacientes puedan reservarlos.
          </EmptyState>
        )}

        {groups.map(({ category, treatments: items }) => (
          <section key={category.id} aria-labelledby={`category-${category.id}`}>
            <div className="mb-3 flex items-baseline justify-between gap-4">
              <h2 id={`category-${category.id}`} className="font-serif text-xl text-foreground">
                {category.label}
              </h2>
              <p className="eyebrow shrink-0">{count(items.length, "tratamiento")}</p>
            </div>
            <ul className="divide-y rounded-lg border bg-card">
              {items.map((treatment) => (
                <TreatmentRow
                  key={treatment.id}
                  treatment={treatment}
                  promotions={visiblePromos}
                  active={activeSwitch.valueOf(treatment.id, treatment.is_active)}
                  toggling={activeSwitch.isPending(treatment.id)}
                  onToggle={(value) => activeSwitch.toggle(treatment.id, value)}
                  onEdit={() => form.show(treatment)}
                  onDelete={() => removal.show(treatment)}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>

      <TreatmentFormDialog
        key={form.key}
        open={form.open}
        treatment={form.target}
        onClose={form.close}
        onSave={(input) =>
          form.target ? updateTreatment(form.target.id, input) : addTreatment(input)
        }
      />

      {removing && (
        <ConfirmDialog
          key={removal.key}
          open={removal.open}
          onClose={removal.close}
          title="Eliminar tratamiento"
          description={
            <>
              Vas a eliminar <strong className="text-foreground">{removing.name}</strong>. Esta
              acción no se puede deshacer.
            </>
          }
          confirmLabel="Eliminar"
          pendingLabel="Eliminando…"
          onConfirm={() => deleteTreatment(removing.id)}
        />
      )}
    </AdminLayout>
  )
}
