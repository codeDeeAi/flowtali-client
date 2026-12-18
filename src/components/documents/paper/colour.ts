/** Small WCAG helpers so any accent colour a user picks stays readable. */
const INK = '#16191d'

function channels(hex: string): [number, number, number] | null {
  let h = hex.trim().replace('#', '')
  if (h.length === 3) h = h.split('').map(c => c + c).join('')
  if (!/^[0-9a-f]{6}/i.test(h)) return null
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
}

function luminance([r, g, b]: [number, number, number]): number {
  const f = (v: number) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

export function contrast(a: string, b: string): number {
  const x = channels(a), y = channels(b)
  if (!x || !y) return 1
  const [hi, lo] = [luminance(x), luminance(y)].sort((m, n) => n - m) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

/** White or ink, whichever reads better on top of the colour. */
export function onColour(hex: string): string {
  return contrast(hex, '#ffffff') >= 4.5 ? '#ffffff' : INK
}

/** The colour itself, darkened only as far as needed to be text on white. */
export function asText(hex: string): string {
  const c = channels(hex)
  if (!c) return INK
  let k = 1
  const toHex = (f: number) => '#' + c.map(v => Math.round(v * f).toString(16).padStart(2, '0')).join('')
  while (k > 0.05 && contrast(toHex(k), '#ffffff') < 4.8) k -= 0.05
  return toHex(k)
}
