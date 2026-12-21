import { readJson, requireAdmin } from "@/lib/api-auth"
import { parseTreatmentInput } from "@/lib/catalog-input"
import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

// PATCH /api/treatments/:id - Update a treatment (admin only)
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const denied = await requireAdmin(supabase)
  if (denied) return denied

  const body = await readJson(request)
  if (!body) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 })

  const parsed = parseTreatmentInput(body, false)
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })
  if (Object.keys(parsed.value).length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 })
  }

  const { data, error } = await supabase
    .from("treatments")
    .update(parsed.value)
    .eq("id", id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  revalidatePath("/")
  return NextResponse.json(data)
}

// DELETE /api/treatments/:id - Delete a treatment (admin only)
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const denied = await requireAdmin(supabase)
  if (denied) return denied

  // Deleting a treatment also removes it from the appointments that used it
  // (their history would lose what was done), so a used one is hidden instead.
  const { count, error: countError } = await supabase
    .from("appointment_treatments")
    .select("id", { count: "exact", head: true })
    .eq("treatment_id", id)
  if (countError) return NextResponse.json({ error: countError.message }, { status: 500 })

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      {
        error:
          "Este tratamiento ya figura en turnos. Para que no se pierda el historial, desactivalo en lugar de eliminarlo.",
      },
      { status: 409 },
    )
  }

  const { error } = await supabase
    .from("treatments")
    .delete()
    .eq("id", id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  revalidatePath("/")
  return NextResponse.json({ success: true })
}
