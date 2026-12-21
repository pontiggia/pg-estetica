// The weekly schedule Paula sets in Admin > Disponibilidad, put in words and
// in the shape search engines read.

export interface WeeklyWindow {
  /** 0 = Sunday ... 6 = Saturday */
  day_of_week: number
  start_time: string
  end_time: string
  is_active: boolean
}

export interface HoursRange {
  /** Days in week order starting on Monday, as day_of_week numbers */
  days: number[]
  opens: string
  closes: string
}

const DAY_NAMES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]
const SCHEMA_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
// Monday first, the way a week is read in Argentina
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

function hhmm(time: string): string {
  return time.slice(0, 5)
}

/** "08:30" -> "8:30", "19:00" -> "19" */
function spoken(time: string): string {
  const [h, m] = hhmm(time).split(":")
  return m === "00" ? String(Number(h)) : `${Number(h)}:${m}`
}

/** Open days grouped into runs of consecutive days that share the same hours */
export function hoursRanges(windows: WeeklyWindow[]): HoursRange[] {
  const ranges: HoursRange[] = []
  let previousOpen = false

  for (const day of WEEK_ORDER) {
    const window = windows.find((w) => w.day_of_week === day && w.is_active)
    if (!window || hhmm(window.start_time) >= hhmm(window.end_time)) {
      previousOpen = false
      continue
    }
    const opens = hhmm(window.start_time)
    const closes = hhmm(window.end_time)
    const last = ranges.at(-1)
    if (previousOpen && last && last.opens === opens && last.closes === closes) {
      last.days.push(day)
    } else {
      ranges.push({ days: [day], opens, closes })
    }
    previousOpen = true
  }

  return ranges
}

function daysInWords(days: number[]): string {
  const first = DAY_NAMES[days[0]]
  const last = DAY_NAMES[days[days.length - 1]]
  if (days.length === 1) return first
  if (days.length === 2) return `${first} y ${last}`
  return `${first} a ${last}`
}

/** "Lunes a viernes de 8:30 a 19:30"; null when no day is open */
export function hoursInWords(windows: WeeklyWindow[]): string | null {
  const ranges = hoursRanges(windows)
  if (ranges.length === 0) return null
  const text = ranges
    .map((r) => `${daysInWords(r.days)} de ${spoken(r.opens)} a ${spoken(r.closes)}`)
    .join("; ")
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** schema.org OpeningHoursSpecification entries */
export function hoursForSchema(windows: WeeklyWindow[]) {
  return hoursRanges(windows).map((r) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: r.days.map((d) => SCHEMA_DAYS[d]),
    opens: r.opens,
    closes: r.closes,
  }))
}
