import { readJson, requireAdmin } from "@/lib/api-auth"
import { parsePromotionInput } from "@/lib/catalog-input"
import { setPromotionTreatments } from "@/lib/promotions-server"
import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

// PATCH /api/promotions/:id - Update a promotion (admin only).
// Send { is_active } alone to switch it on or off; anything else must be the
// whole promotion, as the admin form sends it.
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const supabase = await createClient()
  const denied = await requireAdmin(supabase)
  if (denied) return denied

  const body = await readJson(request)
  if (!body) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 })

  const keys = Object.keys(body)
  if (keys.length === 1 && keys[0] === "is_active") {
    if (typeof body.is_active !== "boolean") {
      return NextResponse.json({ error: "Estado inválido" }, { status: 400 })
    }
    const { data, error } = await supabase
      .from("promotions")
      .update({ is_active: body.is_active })
      .eq("id", id)
      .select()
      .single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    revalidatePath("/")
    return NextResponse.json(data)
  }

  const parsed = parsePromotionInput(body)
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })
  const { treatment_ids, ...fields } = parsed.value

  const { data, error } = await supabase
    .from("promotions")
    .update(fields)
    .eq("id", id)
    .select()
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const linkError = await setPromotionTreatments(supabase, id, treatment_ids)
  if (linkError) return NextResponse.json({ error: linkError }, { status: 500 })

  revalidatePath("/")
  return NextResponse.json({ ...data, treatment_ids })
}

// DELETE /api/promotions/:id - Delete a promotion (admin only). Appointments
// booked with it keep the price they were booked at.
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const supabase = await createClient()
  const denied = await requireAdmin(supabase)
  if (denied) return denied

  const { error } = await supabase.from("promotions").delete().eq("id", id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  revalidatePath("/")
  return NextResponse.json({ success: true })
}
