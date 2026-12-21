import { readJson, requireAdmin } from "@/lib/api-auth"
import { parseTreatmentInput } from "@/lib/catalog-input"
import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

// GET /api/treatments - List all treatments, in catalog order
export async function GET() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("treatments")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// POST /api/treatments - Create a new treatment (admin only)
export async function POST(request: Request) {
  const supabase = await createClient()
  const denied = await requireAdmin(supabase)
  if (denied) return denied

  const body = await readJson(request)
  if (!body) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 })

  const parsed = parseTreatmentInput(body, true)
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })

  const { data, error } = await supabase
    .from("treatments")
    .insert(parsed.value)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  revalidatePath("/")
  return NextResponse.json(data, { status: 201 })
}
