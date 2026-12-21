/**
 * Whole number as Paula may type it: "65000", "65.000", "$ 65.000" or "20%".
 * null when the text is not a whole, non-negative number.
 */
export function parseWholeNumber(text: string): number | null {
  const cleaned = text.replace(/[$%\s]/g, "")
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(cleaned)) return null
  const value = Number(cleaned.replace(/\./g, ""))
  return Number.isSafeInteger(value) ? value : null
}

/** Whole number that may be negative ("-1", "0", "12"); null otherwise */
export function parseInteger(text: string): number | null {
  const cleaned = text.trim()
  if (!/^-?\d+$/.test(cleaned)) return null
  const value = Number(cleaned)
  return Number.isSafeInteger(value) ? value : null
}
