"use client"

import { useMemo } from "react"
import { Plus } from "lucide-react"
import { AdminLayout } from "@/components/admin-layout"
import { ConfirmDialog } from "@/components/admin/admin-dialog"
import { ErrorNote } from "@/components/admin/form-field"
import { EmptyState, LoadError, PageIntro, PageLoading } from "@/components/admin/page-parts"
import { PromoCard } from "@/components/admin/promo-card"
import { PromoFormDialog } from "@/components/admin/promo-form-dialog"
import { PROMO_STATUSES, promoScopeText } from "@/components/admin/promo-text"
import { useDialogTarget } from "@/components/admin/use-dialog-target"
import { useSwitchToggle } from "@/components/admin/use-switch-toggle"
import { Button } from "@/components/ui/button"
import { usePromotions, useTreatments } from "@/hooks/use-api"
import { todayInArgentina } from "@/lib/availability"
import { promoStatus } from "@/lib/pricing"
import type { Promotion } from "@/lib/types"

export default function PromosPage() {
  const {
    promotions,
    loading: promotionsLoading,
    error: promotionsError,
    addPromotion,
    updatePromotion,
    deletePromotion,
  } = usePromotions()
  const { treatments, loading: treatmentsLoading, error: treatmentsError } = useTreatments()

  const form = useDialogTarget<Promotion | null>()
  const removal = useDialogTarget<Promotion>()
  const removing = removal.target
  const activeSwitch = useSwitchToggle((id, value) => updatePromotion(id, { is_active: value }))

  // Running first, then the ones about to start, the finished and the paused
  const listed = useMemo(() => {
    const today = todayInArgentina()
    return promotions
      .map((promo) => ({ promo, status: promoStatus(promo, today) }))
      .sort(
        (a, b) =>
          PROMO_STATUSES[a.status].rank - PROMO_STATUSES[b.status].rank ||
          b.promo.created_at.localeCompare(a.promo.created_at),
      )
  }, [promotions])

  if (promotionsLoading || treatmentsLoading) {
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
      <div className="mx-auto max-w-5xl space-y-8">
        <PageIntro action={newButton("Nueva promo")}>
          Las promos se muestran destacadas en la página de inicio y al reservar. El precio promo
          se aplica solo a los turnos cuya fecha cae dentro de la vigencia; los que ya están
          reservados conservan su precio.
        </PageIntro>

        {promotionsError && <LoadError what="las promos" detail={promotionsError} />}
        {treatmentsError && <LoadError what="los tratamientos" detail={treatmentsError} />}
        {activeSwitch.error && (
          <ErrorNote className="sticky top-20 z-10 bg-card">{activeSwitch.error}</ErrorNote>
        )}

        {!promotionsError && listed.length === 0 && (
          <EmptyState
            eyebrow="Promociones"
            title="Todavía no hay promos"
            action={newButton("Crear la primera promo")}
          >
            Armá una promo con precio especial o descuento, elegí a qué tratamientos aplica y
            entre qué fechas.
          </EmptyState>
        )}

        {listed.length > 0 && (
          <ul className="grid gap-4 lg:grid-cols-2">
            {listed.map(({ promo, status }) => (
              <PromoCard
                key={promo.id}
                promo={promo}
                status={status}
                scope={promoScopeText(promo, treatments)}
                active={activeSwitch.valueOf(promo.id, promo.is_active)}
                toggling={activeSwitch.isPending(promo.id)}
                onToggle={(value) => activeSwitch.toggle(promo.id, value)}
                onEdit={() => form.show(promo)}
                onDelete={() => removal.show(promo)}
              />
            ))}
          </ul>
        )}
      </div>

      <PromoFormDialog
        key={form.key}
        open={form.open}
        promo={form.target}
        treatments={treatments}
        onClose={form.close}
        onSave={(input) =>
          form.target ? updatePromotion(form.target.id, input) : addPromotion(input)
        }
      />

      {removing && (
        <ConfirmDialog
          key={removal.key}
          open={removal.open}
          onClose={removal.close}
          title="Eliminar promo"
          description={
            <>
              Vas a eliminar <strong className="text-foreground">{removing.title}</strong>. Los
              turnos ya reservados con esta promo conservan su precio.
            </>
          }
          confirmLabel="Eliminar"
          pendingLabel="Eliminando…"
          onConfirm={() => deletePromotion(removing.id)}
        />
      )}
    </AdminLayout>
  )
}
