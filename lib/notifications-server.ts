import type { SupabaseClient } from "@supabase/supabase-js"
import type { SendResult } from "./whatsapp"

/**
 * Records the outcome of a WhatsApp notice so the admin panel can warn when
 * they stop arriving. Never throws.
 */
export async function recordNotification(
  supabase: SupabaseClient,
  appointmentId: string,
  kind: "new_appointment" | "cancelled_appointment",
  result: SendResult,
): Promise<void> {
  try {
    const { error } = await supabase.rpc("log_notification", {
      p_appointment_id: appointmentId,
      p_kind: kind,
      p_ok: result.ok,
      p_error: result.error,
    })
    if (error) console.error("[WhatsApp] Could not record the notice:", error.message)
  } catch (err) {
    console.error("[WhatsApp] Could not record the notice:", err)
  }
}
