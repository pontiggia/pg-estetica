import type { SupabaseClient } from "@supabase/supabase-js"
import type { Promotion } from "./types"

interface PromotionRow extends Omit<Promotion, "treatment_ids"> {
  promotion_treatments: { treatment_id: string }[] | null
}

/** Every promotion with the ids of the treatments it applies to, newest first */
export async function loadPromotions(supabase: SupabaseClient): Promise<Promotion[]> {
  const { data, error } = await supabase
    .from("promotions")
    .select("*, promotion_treatments(treatment_id)")
    .order("created_at", { ascending: false })

  if (error) throw new Error(error.message)

  return (data as PromotionRow[]).map(({ promotion_treatments, ...promo }) => ({
    ...promo,
    treatment_ids: (promotion_treatments ?? []).map((row) => row.treatment_id),
  }))
}

/** Replaces the treatments a promotion applies to */
export async function setPromotionTreatments(
  supabase: SupabaseClient,
  promotionId: string,
  treatmentIds: string[],
): Promise<string | null> {
  const { error: deleteError } = await supabase
    .from("promotion_treatments")
    .delete()
    .eq("promotion_id", promotionId)
  if (deleteError) return deleteError.message

  if (treatmentIds.length === 0) return null

  const { error: insertError } = await supabase
    .from("promotion_treatments")
    .insert(treatmentIds.map((treatment_id) => ({ promotion_id: promotionId, treatment_id })))
  return insertError?.message ?? null
}
