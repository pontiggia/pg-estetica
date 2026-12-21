export type Role = "client" | "admin"

export type AppointmentStatus = "confirmed" | "cancelled" | "completed"

export interface Profile {
  id: string
  full_name: string
  email: string
  phone: string | null
  avatar_url: string | null
  role: Role
  created_at: string
  updated_at: string
}

export type TreatmentCategory = "facial" | "corporal" | "packs" | "otros"

export interface Treatment {
  id: string
  name: string
  is_active: boolean
  category: TreatmentCategory
  description: string | null
  /** Pesos. null = "a consultar" */
  price: number | null
  /** Short text shown next to the price, e.g. "Pack x8 sesiones" */
  price_note: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

export type PromotionKind = "fixed_price" | "percent" | "amount"

export interface Promotion {
  id: string
  title: string
  description: string | null
  kind: PromotionKind
  value: number
  /** Every treatment with a price, except packs */
  applies_to_all: boolean
  /** Appointment dates the promo is valid for (inclusive, yyyy-MM-dd) */
  starts_on: string | null
  ends_on: string | null
  is_active: boolean
  is_featured: boolean
  /** Only meaningful when applies_to_all is false */
  treatment_ids: string[]
  created_at: string
  updated_at: string
}

/** A treatment as it was booked: name plus the price it was booked with */
export interface BookedTreatment {
  id: string
  name: string
  list_price: number | null
  unit_price: number | null
  promotion: { id: string; title: string } | null
}

export interface NotificationLogEntry {
  id: string
  appointment_id: string | null
  kind: "new_appointment" | "cancelled_appointment"
  ok: boolean
  error: string | null
  created_at: string
}

export interface Appointment {
  id: string
  client_id: string
  date: string
  start_time: string
  end_time: string
  status: AppointmentStatus
  notes: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  client?: Profile
  treatments?: BookedTreatment[]
}

export interface AppointmentTreatment {
  id: string
  appointment_id: string
  treatment_id: string
}

export interface Availability {
  id: string
  day_of_week: number
  start_time: string
  end_time: string
  is_active: boolean
  created_at: string
}

export interface AvailabilityOverride {
  id: string
  date: string
  start_time: string | null
  end_time: string | null
  is_blocked: boolean
  reason: string | null
  blocked_slots: string[]
  created_at: string
}

export interface TimeSlot {
  time: string
  available: boolean
}
