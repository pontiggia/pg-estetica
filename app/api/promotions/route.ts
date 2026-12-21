import { readJson, requireAdmin } from "@/lib/api-auth"
import { parsePromotionInput } from "@/lib/catalog-input"
import { loadPromotions, setPromotionTreatments } from "@/lib/promotions-server"
import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

// GET /api/promotions - Every promotion (the pages decide which ones to show)
export async function GET() {
  const supabase = await createClient()
  try {
    return NextResponse.json(await loadPromotions(supabase))
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// POST /api/promotions - Create a promotion (admin only)
export async function POST(request: Request) {
  const supabase = await createClient()
  const denied = await requireAdmin(supabase)
  if (denied) return denied

  const body = await readJson(request)
  if (!body) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 })

  const parsed = parsePromotionInput(body)
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })
  const { treatment_ids, ...fields } = parsed.value

  const { data, error } = await supabase.from("promotions").insert(fields).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const linkError = await setPromotionTreatments(supabase, data.id, treatment_ids)
  if (linkError) {
    // Do not leave a promo that applies to nothing
    await supabase.from("promotions").delete().eq("id", data.id)
    return NextResponse.json({ error: linkError }, { status: 500 })
  }

  revalidatePath("/")
  return NextResponse.json({ ...data, treatment_ids }, { status: 201 })
}
