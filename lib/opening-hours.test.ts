import { test } from "node:test"
import assert from "node:assert/strict"
import { hoursForSchema, hoursInWords, hoursRanges, type WeeklyWindow } from "./opening-hours.ts"

const day = (day_of_week: number, start = "08:30:00", end = "19:30:00", is_active = true): WeeklyWindow => ({
  day_of_week,
  start_time: start,
  end_time: end,
  is_active,
})
const closed = (d: number) => day(d, "00:00:00", "00:00:00", false)

const weekdays = [closed(0), day(1), day(2), day(3), day(4), day(5), closed(6)]

test("Monday to Friday with the same hours reads as one range", () => {
  assert.equal(hoursInWords(weekdays), "Lunes a viernes de 8:30 a 19:30")
  assert.deepEqual(hoursRanges(weekdays), [{ days: [1, 2, 3, 4, 5], opens: "08:30", closes: "19:30" }])
})

test("different hours and gaps make separate ranges", () => {
  const mixed = [day(1), day(2), day(4), day(6, "09:00:00", "13:00:00"), closed(0), closed(3), closed(5)]
  assert.equal(
    hoursInWords(mixed),
    "Lunes y martes de 8:30 a 19:30; jueves de 8:30 a 19:30; sábado de 9 a 13",
  )
})

test("a week running into Sunday keeps Sunday last", () => {
  const all = [0, 1, 2, 3, 4, 5, 6].map((d) => day(d, "10:00:00", "18:00:00"))
  assert.equal(hoursInWords(all), "Lunes a domingo de 10 a 18")
})

test("inactive days and empty windows are closed", () => {
  assert.equal(hoursInWords([closed(1), day(2, "10:00:00", "10:00:00")]), null)
  assert.deepEqual(hoursForSchema([]), [])
})

test("schema entries use English day names and 24h times", () => {
  assert.deepEqual(hoursForSchema(weekdays), [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "08:30",
      closes: "19:30",
    },
  ])
})
