"use client"

import { Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { formatPrice } from "@/lib/catalog"
import { promoBadge, promoDatesLabel, type PromoStatus } from "@/lib/pricing"
import type { Promotion } from "@/lib/types"
import { cn } from "@/lib/utils"
import { touchTarget } from "./form-field"
import { PROMO_STATUSES } from "./promo-text"

/** One promo in the admin list: what it offers, when, to what, and its actions */
export function PromoCard({
  promo,
  status,
  scope,
  active,
  toggling,
  onToggle,
  onEdit,
  onDelete,
}: {
  promo: Promotion
  status: PromoStatus
  /** The treatments it reaches, already in words */
  scope: string
  active: boolean
  toggling: boolean
  onToggle: (active: boolean) => void
  onEdit: () => void
  onDelete: () => void
}) {
  const { label, badge, dot } = PROMO_STATUSES[status]
  const running = status === "active" || status === "scheduled"
  const switchId = `promo-active-${promo.id}`

  return (
    <li className="flex flex-col rounded-lg border bg-card">
      <div className="flex-1 space-y-4 p-5">
        <p
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold text-foreground",
            badge,
          )}
        >
          <span aria-hidden="true" className={cn("size-1.5 rounded-full", dot)} />
          {label}
        </p>

        <div className="space-y-1.5">
          <h2
            className={cn(
              "font-serif text-xl leading-snug",
              running ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {promo.title}
          </h2>
          {promo.description && (
            <p className="text-sm leading-relaxed text-muted-foreground">{promo.description}</p>
          )}
        </div>

        <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-foreground">
          <span
            className="rounded-full bg-blue-pale px-3 py-1 text-sm font-semibold text-foreground"
          >
            {promoBadge(promo, formatPrice)}
          </span>
          {promo.kind === "fixed_price" ? "cada tratamiento incluido" : "de descuento"}
        </p>

        <dl className="space-y-3 border-t pt-4 text-sm">
          <div>
            <dt className="eyebrow">Vigencia</dt>
            <dd className="mt-1 text-foreground">
              {promoDatesLabel(promo) ?? "Sin fecha de fin"}
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Aplica a</dt>
            <dd className="mt-1 text-foreground">{scope}</dd>
          </div>
          <div>
            <dt className="eyebrow">Página de inicio</dt>
            <dd className="mt-1 text-foreground">
              {promo.is_featured ? "Destacada" : "No se destaca"}
            </dd>
          </div>
        </dl>
      </div>

      <div className="flex items-center justify-between gap-3 border-t py-2.5 pl-5 pr-3">
        <div className="flex items-center gap-3">
          <Switch
            id={switchId}
            checked={active}
            disabled={toggling}
            onCheckedChange={onToggle}
            className={touchTarget}
          />
          <label htmlFor={switchId} className="text-sm text-foreground">
            Activa
            <span className="sr-only">: {promo.title}</span>
          </label>
        </div>
        <div className="flex items-center gap-1">
          <Button type="button" variant="outline" onClick={onEdit}>
            <Pencil aria-hidden="true" />
            Editar
            <span className="sr-only">: {promo.title}</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            onClick={onDelete}
          >
            <Trash2 aria-hidden="true" />
            <span className="sr-only">Eliminar {promo.title}</span>
          </Button>
        </div>
      </div>
    </li>
  )
}
