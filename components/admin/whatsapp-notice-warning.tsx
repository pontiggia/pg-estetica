"use client"

import { TriangleAlert } from "lucide-react"
import { useNotificationLog } from "@/hooks/use-api"

const whenFormat = new Intl.DateTimeFormat("es-AR", {
  timeZone: "America/Argentina/Buenos_Aires",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

/**
 * Warns Paula when the WhatsApp notice of the latest booking or cancellation
 * could not be sent. Shows nothing while the notices work, and nothing when
 * the log itself cannot be read.
 */
export function WhatsAppNoticeWarning() {
  const { notifications, error } = useNotificationLog()

  // Newest first: the failures since the last notice that did go out
  const firstSent = notifications.findIndex((entry) => entry.ok)
  const failedInARow = firstSent === -1 ? notifications.length : firstSent
  const latest = notifications[0]

  if (error || !latest || latest.ok) return null

  return (
    <section
      role="alert"
      className="flex gap-4 rounded-lg border border-warning/40 bg-warning/10 p-4 sm:p-5"
    >
      <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
      <div className="min-w-0 space-y-2">
        <h2 className="font-serif text-lg leading-snug text-foreground">
          Los avisos por WhatsApp no están llegando
        </h2>
        <p className="text-sm leading-relaxed text-foreground">
          El último aviso de turno no se pudo enviar (
          {whenFormat.format(new Date(latest.created_at))}). Los turnos se reservan igual, pero no
          te llega el mensaje.
          {failedInARow > 1 &&
            (firstSent === -1
              ? ` Ninguno de los últimos ${failedInARow} avisos se pudo enviar.`
              : ` Ya son ${failedInARow} avisos seguidos sin enviar.`)}
        </p>
        {latest.error && (
          <p className="break-words font-mono text-xs leading-relaxed text-ink-soft">
            {latest.error}
          </p>
        )}
      </div>
    </section>
  )
}
