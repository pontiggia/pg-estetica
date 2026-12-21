import { format } from "date-fns"
import { es } from "date-fns/locale"

const GRAPH_API_VERSION = "v25.0"
const TEMPLATE_LANGUAGE = "es"

export interface SendResult {
  ok: boolean
  /** Why it was not sent, in a form that is useful in the admin panel */
  error: string | null
}

/**
 * WhatsApp rejects template variables with line breaks, tabs or more than
 * four spaces in a row (error 132018), and treatment names typed by hand
 * often have them.
 */
export function cleanTemplateParam(text: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim()
  return cleaned || "—"
}

/** Turns Meta's error body into one readable line */
export function describeGraphError(status: number, body: string): string {
  try {
    const error = JSON.parse(body)?.error
    if (error) {
      const code = [error.code, error.error_subcode].filter(Boolean).join("/")
      const detail = error.error_data?.details || error.message || "sin detalle"
      return `Meta ${status}${code ? ` (${code})` : ""}: ${detail}`.slice(0, 400)
    }
  } catch {
    // Not JSON: fall through to the raw text
  }
  return `Meta ${status}: ${body}`.slice(0, 400)
}

/**
 * Sends a template message to Paula. Never throws: the result says whether
 * WhatsApp accepted it, so the caller can record a failure. A booking must
 * never fail because the notice could not be sent.
 */
async function sendTemplate(templateName: string, params: string[]): Promise<SendResult> {
  const token = process.env.WHATSAPP_API_TOKEN
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID
  const adminPhone = process.env.WHATSAPP_ADMIN_PHONE

  if (!token || !phoneNumberId || !adminPhone) {
    const missing = [
      !token && "WHATSAPP_API_TOKEN",
      !phoneNumberId && "WHATSAPP_PHONE_NUMBER_ID",
      !adminPhone && "WHATSAPP_ADMIN_PHONE",
    ].filter(Boolean)
    const error = `Faltan variables de entorno: ${missing.join(", ")}`
    console.warn("[WhatsApp]", error)
    return { ok: false, error }
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: adminPhone,
          type: "template",
          template: {
            name: templateName,
            language: { code: TEMPLATE_LANGUAGE },
            components: [
              {
                type: "body",
                parameters: params.map((text) => ({
                  type: "text",
                  text: cleanTemplateParam(text),
                })),
              },
            ],
          },
        }),
        signal: AbortSignal.timeout(10_000),
      },
    )

    if (!res.ok) {
      const error = describeGraphError(res.status, await res.text())
      console.error("[WhatsApp] Send failed:", templateName, error)
      return { ok: false, error }
    }

    console.log("[WhatsApp] Sent:", templateName)
    return { ok: true, error: null }
  } catch (err) {
    const error = `No se pudo contactar a Meta: ${err instanceof Error ? err.message : String(err)}`
    console.error("[WhatsApp]", error)
    return { ok: false, error }
  }
}

function formatDate(dateStr: string): string {
  // Noon avoids a day shift whatever the server timezone is
  return format(new Date(dateStr + "T12:00:00"), "EEEE d 'de' MMMM", { locale: es })
}

function formatTime(timeStr: string): string {
  return timeStr.slice(0, 5)
}

export function notifyNewAppointment(details: {
  clientName: string
  date: string
  time: string
  treatments: string
  clientPhone: string
}): Promise<SendResult> {
  return sendTemplate(process.env.WHATSAPP_TEMPLATE_NEW || "nueva_cita", [
    details.clientName,
    formatDate(details.date),
    formatTime(details.time),
    details.treatments,
    details.clientPhone,
  ])
}

export function notifyCancelledAppointment(details: {
  clientName: string
  date: string
  time: string
  clientPhone: string
}): Promise<SendResult> {
  return sendTemplate(process.env.WHATSAPP_TEMPLATE_CANCELLED || "cita_cancelada", [
    details.clientName,
    formatDate(details.date),
    formatTime(details.time),
    details.clientPhone,
  ])
}
