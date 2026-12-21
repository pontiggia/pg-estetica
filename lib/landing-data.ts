// What the public pages (landing, llms.txt) read from the database. Uses the
// cookieless client, so those pages can be cached.
import { todayInArgentina } from "./availability"
import { compareTreatments } from "./catalog"
import type { WeeklyWindow } from "./opening-hours"
import { promoVisibleOn } from "./pricing"
import { loadPromotions } from "./promotions-server"
import { createPublicClient } from "./supabase/public"
import type { Promotion, Treatment } from "./types"

// What the original page listed, used until the treatments have a category
const FALLBACK_FACIAL = [
  "Dermaplaning",
  "Glow Recovery facial + botas",
  "Limpieza facial básica",
  "Limpieza facial + radiofrecuencia",
  "Limpieza profunda con extracciones + cabina de láser frío",
  "Microneedling facial",
  "Perfilado de cejas",
  "Peelings químicos",
]
const FALLBACK_CORPORAL = [
  "Botas de presoterapia",
  "Exfoliación e hidratación corporal",
  "Masaje reductor corporal con aparatología",
  "Microneedling corporal",
  "Tratamiento de estrías",
]

export interface ServiceItem {
  name: string
  description: string | null
}

export interface LandingData {
  /** Promos Paula chose to feature that have not ended */
  promos: Promotion[]
  facial: ServiceItem[]
  corporal: ServiceItem[]
  /** Weekly schedule; empty when it could not be read */
  hours: WeeklyWindow[]
}

function services(treatments: Treatment[], category: string, fallback: string[]): ServiceItem[] {
  const own = treatments.filter((t) => t.category === category).sort(compareTreatments)
  return own.length
    ? own.map((t) => ({ name: t.name, description: t.description }))
    : fallback.map((name) => ({ name, description: null }))
}

/**
 * Never throws: a public page must always render, so anything that cannot be
 * read falls back to the fixed content.
 */
export async function loadLandingData(): Promise<LandingData> {
  const supabase = createPublicClient()
  const today = todayInArgentina()

  const [promos, treatments, hours] = await Promise.all([
    loadPromotions(supabase)
      .then((all) =>
        all
          .filter((p) => p.is_featured && promoVisibleOn(p, today))
          .sort((a, b) => (a.ends_on ?? "9999").localeCompare(b.ends_on ?? "9999")),
      )
      .catch((error) => {
        console.error("[Landing] Promotions:", error)
        return [] as Promotion[]
      }),
    supabase
      .from("treatments")
      .select("*")
      .eq("is_active", true)
      .then(({ data, error }) => {
        if (error) console.error("[Landing] Treatments:", error.message)
        return (data ?? []) as Treatment[]
      }),
    supabase
      .from("availability")
      .select("day_of_week, start_time, end_time, is_active")
      .then(({ data, error }) => {
        if (error) console.error("[Landing] Availability:", error.message)
        return (data ?? []) as WeeklyWindow[]
      }),
  ])

  return {
    promos,
    facial: services(treatments, "facial", FALLBACK_FACIAL),
    corporal: services(treatments, "corporal", FALLBACK_CORPORAL),
    hours,
  }
}
