const cache = new Map<string, Intl.NumberFormat>()

/** A currency amount in the reader's language: ₦1,250,000 or 1 250 000 ₦. */
export function formatMoney(
  amount: number,
  currency: string,
  locale: string,
  { compact = false, cents = true }: { compact?: boolean; cents?: boolean } = {},
): string {
  const key = [currency, locale, compact, cents].join()
  let f = cache.get(key)
  if (!f) {
    const digits: Intl.NumberFormatOptions = compact
      ? { notation: 'compact', maximumFractionDigits: 1 }
      : cents ? {} : { maximumFractionDigits: 0, minimumFractionDigits: 0 }
    try {
      f = new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol', ...digits })
    } catch {
      f = new Intl.NumberFormat(locale, digits)
    }
    cache.set(key, f)
  }
  return f.format(amount)
}

/** The currency in words, in the reader's language. */
export function currencyName(code: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: 'currency' }).of(code) ?? code
  } catch {
    return code
  }
}

/** Reads the calendar day as written, so time zones never shift it. */
export function formatDay(
  iso: string | null | undefined,
  locale: string,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' },
): string {
  if (!iso) return ''
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y!, (m ?? 1) - 1, d ?? 1).toLocaleDateString(locale, options)
}
