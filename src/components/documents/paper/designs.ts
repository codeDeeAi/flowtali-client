/** Every paper design, what it is drawn with and what it can be used for. */
export type DocKind = 'invoice' | 'receipt' | 'letterhead'

export const INVOICE_DESIGNS = ['classic', 'modern', 'minimal', 'bold', 'executive', 'trade', 'catalogue', 'headline', 'statement', 'stages', 'folio', 'export'] as const
export const RECEIPT_DESIGNS = ['classic', 'modern', 'minimal', 'bold', 'executive', 'trade', 'till', 'book', 'thanks', 'certificate', 'rent', 'ticket', 'tag'] as const
export const LETTER_DESIGNS = ['classic', 'modern', 'minimal', 'bold', 'legal', 'executive', 'proposal', 'school', 'monogram', 'centred', 'spine', 'ground', 'window'] as const
/** Designs both kinds have, so an organisation can make one its default. */
export const SHARED_DESIGNS = ['classic', 'modern', 'minimal', 'bold', 'executive', 'trade'] as const

export type InvoiceDesign = (typeof INVOICE_DESIGNS)[number]
export type ReceiptDesign = (typeof RECEIPT_DESIGNS)[number]
export type LetterDesign = (typeof LETTER_DESIGNS)[number]

/** Colour each design looks best in. Applied when a design is picked fresh. */
export const DESIGN_COLOUR: Record<string, string> = {
  classic: '#1f3a68', modern: '#2747d8', minimal: '#1c1c1c', bold: '#5b1440', executive: '#173b33',
  trade: '#f7c600', till: '#111111', book: '#1c2f57', legal: '#173b33', proposal: '#2747d8', school: '#7a1533',
  catalogue: '#1d6a5b', headline: '#d6361f', thanks: '#0b5a7d', certificate: '#6a1f3c', monogram: '#1f4e8c', centred: '#5c2036',
  statement: '#8a3b12', stages: '#b4532a', folio: '#24506b', export: '#0f5c7a', rent: '#2f5d3a', ticket: '#3b2a86', tag: '#c2410c',
  spine: '#c81e5b', ground: '#24543b', window: '#005f73',
}

export const DEFAULT_ACCENT = '#0b3b2a'

export const ACCENT_SWATCHES = [
  '#0b3b2a', '#173b33', '#1f3a68', '#2747d8', '#0f6f8c', '#5b1440', '#7a1533', '#a3152f', '#f7c600', '#1c1c1c',
]

const FONT: Record<string, string> = {
  classic: "'Commissioner Variable'",
  modern: "'Reddit Sans Variable'",
  minimal: "'Jost Variable'",
  bold: "'Anek Latin Variable'",
  executive: "'Bitter Variable'",
  trade: "'IBM Plex Sans Variable'",
  till: "'Reddit Mono Variable'",
  book: "'Commissioner Variable'",
  legal: "'Bitter Variable'",
  proposal: "'Reddit Sans Variable'",
  school: "'Commissioner Variable'",
  catalogue: "'Red Hat Text Variable'",
  headline: "'Sofia Sans Variable'",
  thanks: "'Andada Pro Variable'",
  certificate: "'Libre Caslon Text'",
  monogram: "'Newsreader Variable'",
  centred: "'EB Garamond Variable'",
  statement: "'Asap Variable'",
  stages: "'Encode Sans Variable'",
  folio: "'Spectral'",
  export: "'Saira Semi Condensed'",
  rent: "'Zilla Slab'",
  ticket: "'Anek Latin Variable'",
  tag: "'Sometype Mono Variable'",
  spine: "'Epilogue Variable'",
  ground: "'Alegreya Sans'",
  window: "'Fira Sans'",
}

/** A second face for large type. Used only with the design's own font. */
const DISPLAY: Record<string, string> = {
  catalogue: "'Red Hat Display Variable'",
  headline: "'Sofia Sans Extra Condensed Variable'",
  certificate: "'Libre Caslon Display'",
  ticket: "'Big Shoulders Display Variable'",
  tag: "'Big Shoulders Display Variable'",
  spine: "'Syne Variable'",
}
export function displayFont(design: string, font: string): string {
  const key = design.split('-').pop()!
  return DISPLAY[key] && font.startsWith(FONT[key]!) ? `${DISPLAY[key]}, ${font}` : font
}

/**
 * The saved font, unless it is empty or the old app-font default, in which
 * case the design keeps the face it was drawn with. Overpass stands behind
 * every face because it has the naira sign and the rest of the currencies.
 */
export function designFont(design: string, chosen: string | null | undefined): string {
  const own = FONT[design] ?? FONT.classic!
  const picked = chosen && !chosen.startsWith('var(--font-sans') ? chosen : own
  return `${picked}, 'Overpass Variable', sans-serif`
}

/** Value saved for "let the design decide". Kept as the old default so saved documents still match. */
export const DESIGN_FONT_VALUE = 'var(--font-sans)'

export const FONT_CHOICES = [
  { value: "'Commissioner Variable'", label: 'Commissioner' },
  { value: "'Reddit Sans Variable'", label: 'Reddit Sans' },
  { value: "'Jost Variable'", label: 'Jost' },
  { value: "'Anek Latin Variable'", label: 'Anek Latin' },
  { value: "'Bitter Variable'", label: 'Bitter' },
  { value: "'IBM Plex Sans Variable'", label: 'IBM Plex Sans' },
  { value: "'Reddit Mono Variable'", label: 'Reddit Mono' },
]

/** Natural page size in CSS pixels. Height 0 means "as long as it needs". */
export function paperSize(design: string): { width: number; height: number } {
  if (design === 'till') return { width: 340, height: 0 }
  if (design === 'book') return { width: 794, height: 430 }
  if (design === 'thanks') return { width: 559, height: 794 }
  if (design === 'ticket') return { width: 794, height: 316 }
  if (design === 'tag') return { width: 300, height: 772 }
  if (design === 'certificate' || design === 'rent') return { width: 794, height: 560 }
  return { width: 794, height: 1123 }
}
