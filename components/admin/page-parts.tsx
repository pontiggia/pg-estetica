import type { ReactNode } from "react"
import { Loader2 } from "lucide-react"

/** Spinner shown while a page loads its data for the first time */
export function PageLoading() {
  return (
    <div className="flex items-center justify-center py-20" role="status">
      <Loader2 className="size-7 animate-spin text-blue-text" aria-hidden="true" />
      <span className="sr-only">Cargando…</span>
    </div>
  )
}

/** Opening lines of a page with its main action */
export function PageIntro({ children, action }: { children: ReactNode; action: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
      <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">{children}</p>
      <div className="shrink-0">{action}</div>
    </div>
  )
}

/** The data of the page could not be loaded: what happened, in plain words */
export function LoadError({ what, detail }: { what: string; detail: string }) {
  return (
    <div role="alert" className="rounded-lg border border-destructive/30 bg-card p-4">
      <p className="text-sm font-medium text-foreground">No se pudieron cargar {what}.</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Recargá la página. Si sigue pasando, avisale a quien mantiene el sistema.
      </p>
      <p className="mt-2 break-words font-mono text-xs text-muted-foreground">{detail}</p>
    </div>
  )
}

/** Shown in place of a list that has nothing yet */
export function EmptyState({
  eyebrow,
  title,
  children,
  action,
}: {
  eyebrow: string
  title: string
  children: ReactNode
  action: ReactNode
}) {
  return (
    <div className="rounded-lg border bg-card px-6 py-12 text-center">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 font-serif text-2xl text-foreground">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
        {children}
      </p>
      <div className="mt-6">{action}</div>
    </div>
  )
}
