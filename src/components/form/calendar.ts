/** Calendar dates as plain YYYY-MM-DD text, so no time zone can move them. */
const pad = (n: number, size = 2) => String(n).padStart(size, '0')

export const toIso = (d: Date) => `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function fromIso(value?: string | null): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? '')
  if (!m) return null
  const d = new Date(+m[1]!, +m[2]! - 1, +m[3]!)
  return d.getMonth() === +m[2]! - 1 ? d : null
}

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

/** The same day in another month, or that month's last day if it is shorter. */
export function addMonths(d: Date, n: number): Date {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate()
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last))
}

/** 0 for Sunday, 1 for Monday. Only American-style English starts on Sunday. */
export const weekStart = (locale: string, region = navigator.language) =>
  locale.startsWith('en') && /^en-(US|CA|AU)$/i.test(region) ? 0 : 1

/** Six weeks, so the calendar never changes height between months. */
export function monthGrid(month: Date, start: number): Date[][] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const from = addDays(first, -((first.getDay() - start + 7) % 7))
  return Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(from, w * 7 + d)))
}
