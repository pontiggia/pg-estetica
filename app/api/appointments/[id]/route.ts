import { createClient } from "@/lib/supabase/server"
import { recordNotification } from "@/lib/notifications-server"
import { notifyCancelledAppointment } from "@/lib/whatsapp"
import { after, NextResponse } from "next/server"

// GET /api/appointments/:id - Get single appointment with details
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("appointments")
    .select(`
      *,
      client:profiles!appointments_client_id_fkey(id, full_name, email, phone),
      treatments:appointment_treatments(
        list_price, unit_price,
        promotion:promotions(id, title),
        treatment:treatments(id, name)
      )
    `)
    .eq("id", id)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  type Row = {
    list_price: number | null
    unit_price: number | null
    promotion: { id: string; title: string } | null
    treatment: { id: string; name: string } | null
  }
  const formatted = {
    ...data,
    treatments: ((data.treatments ?? []) as unknown as Row[])
      .filter((row) => row.treatment)
      .map((row) => ({
        id: row.treatment!.id,
        name: row.treatment!.name,
        list_price: row.list_price,
        unit_price: row.unit_price,
        promotion: row.promotion,
      })),
  }

  return NextResponse.json(formatted)
}

// PATCH /api/appointments/:id - Update appointment (status, notes)
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await request.json()
  const updates: Record<string, unknown> = {}

  if (body.status !== undefined) {
    if (!["confirmed", "cancelled", "completed"].includes(body.status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 })
    }
    updates.status = body.status
  }
  if (body.notes !== undefined) updates.notes = body.notes

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 })
  }

  const [{ data: profile }, { data: current }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).single(),
    supabase.from("appointments").select("*").eq("id", id).single(),
  ])

  if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 })

  // Patients can only cancel their own confirmed appointments. Anything else
  // (e.g. confirming a cancelled one again) could take a slot that has since
  // been booked or blocked.
  if (profile?.role !== "admin") {
    if (updates.status !== "cancelled") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }
    // Already cancelled (e.g. by the admin while the page was open)
    if (current.status === "cancelled") return NextResponse.json(current)
    if (current.status !== "confirmed") {
      return NextResponse.json({ error: "Solo se pueden cancelar turnos confirmados" }, { status: 409 })
    }
    // Same rule "Mis turnos" shows: up to 24 hours before (Argentina, UTC-3)
    const startsAt = new Date(`${current.date}T${current.start_time}-03:00`)
    if (startsAt.getTime() - Date.now() < 24 * 60 * 60 * 1000) {
      return NextResponse.json(
        { error: "Los turnos se pueden cancelar hasta 24 horas antes" },
        { status: 409 },
      )
    }
  }

  // Only if the status did not change meanwhile, so that two simultaneous
  // cancellations change (and notify) once
  const { data: updated, error } = await supabase
    .from("appointments")
    .update(updates)
    .eq("id", id)
    .eq("status", current.status)
    .select()

  if (error) {
    // Unique index violation — the slot was booked again meanwhile
    if (error.code === "23505") {
      return NextResponse.json({ error: "Este horario ya está reservado" }, { status: 409 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const data = updated?.[0]
  if (!data) {
    const { data: latest } = await supabase.from("appointments").select("*").eq("id", id).single()
    if (latest && updates.status === latest.status) return NextResponse.json(latest)
    return NextResponse.json(
      { error: "El turno cambió mientras tanto. Recargá la página." },
      { status: 409 },
    )
  }

  // Notify Paula about the cancellation once the response is on its way
  if (data.status === "cancelled" && current.status !== "cancelled") {
    const { data: details, error: detailsError } = await supabase
      .from("appointments")
      .select(`
        date, start_time,
        client:profiles!appointments_client_id_fkey(full_name, phone)
      `)
      .eq("id", id)
      .single()

    if (detailsError) {
      console.error("[Appointments] Details query failed:", detailsError.message)
    }

    if (details?.client) {
      const client = details.client as unknown as { full_name: string; phone: string | null }
      after(async () => {
        const result = await notifyCancelledAppointment({
          clientName: client.full_name,
          date: details.date,
          time: details.start_time,
          clientPhone: (client.phone || "").replace(/[^0-9]/g, "") || "—",
        })
        await recordNotification(supabase, id, "cancelled_appointment", result)
      })
    }
  }

  return NextResponse.json(data)
}

// DELETE /api/appointments/:id - Hard-delete a cancelled or completed appointment (admin only)
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  // Check admin role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single()

  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  // Guard: only allow deleting cancelled or completed appointments
  const { data: appointment } = await supabase
    .from("appointments")
    .select("status")
    .eq("id", id)
    .single()

  if (!appointment) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  if (appointment.status === "confirmed") {
    return NextResponse.json({ error: "Cannot delete a confirmed appointment" }, { status: 409 })
  }

  const { error } = await supabase.from("appointments").delete().eq("id", id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return new NextResponse(null, { status: 204 })
}
