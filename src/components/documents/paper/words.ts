import { toCardinal as en } from 'n2words/en-GB'
import { toCardinal as cs } from 'n2words/cs-CZ'
import { toCardinal as de } from 'n2words/de-DE'
import { toCardinal as fr } from 'n2words/fr-FR'

const SPELL: Record<string, (n: number) => string> = { en, cs, de, fr }

/** 450000 NGN → "Four hundred and fifty thousand Nigerian nairas". */
export function amountInWords(amount: number, currency: string, locale: string): string {
  const spell = SPELL[locale] ?? en
  const whole = Math.trunc(Math.abs(amount))
  const cents = Math.round((Math.abs(amount) - whole) * 100)
  let unit = currency
  try {
    unit = new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'name', maximumFractionDigits: 0 })
      .formatToParts(whole).find(p => p.type === 'currency')?.value ?? currency
  } catch { /* unknown code: print it as is */ }
  const words = spell(whole)
  const text = `${words.charAt(0).toUpperCase()}${words.slice(1)} ${unit}`
  return cents ? `${text}, ${String(cents).padStart(2, '0')}/100` : text
}
