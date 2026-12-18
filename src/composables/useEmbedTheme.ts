import { onMounted, onUnmounted } from 'vue'

export interface EmbedAppearance {
  primaryColor?: string
  backgroundColor?: string
  textColor?: string
  fontFamily?: string
  borderRadius?: string
}

const CSS_VARS: Record<Exclude<keyof EmbedAppearance, 'primaryColor'>, string[]> = {
  backgroundColor: ['--color-gray-100'],
  textColor: ['--color-gray-1000'],
  fontFamily: ['--font-sans'],
  borderRadius: ['--embed-radius', '--radius-field', '--radius-md', '--radius-lg', '--radius-xl', '--radius-2xl'],
}

/** Black or white, whichever reads better on the host's colour. */
function readableOn(colour: string): string | null {
  const ctx = document.createElement('canvas').getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = colour
  ctx.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data
  const lin = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)
  const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  return 1.05 / (lum + 0.05) >= (lum + 0.05) / 0.05 ? '#ffffff' : '#000000'
}

function applyAppearance(appearance: EmbedAppearance) {
  const { style } = document.documentElement
  for (const [key, vars] of Object.entries(CSS_VARS) as [keyof typeof CSS_VARS, string[]][]) {
    const value = appearance[key]
    if (value) vars.forEach(v => style.setProperty(v, value))
  }
  const primary = appearance.primaryColor
  if (primary && CSS.supports('color', primary)) {
    style.setProperty('--color-green-700', primary)
    style.setProperty('--color-green-800', `color-mix(in srgb, ${primary} 85%, black)`)
    style.setProperty('--color-green-600', `color-mix(in srgb, ${primary} 85%, white)`)
    const text = readableOn(primary)
    if (text) style.setProperty('--color-bg-100', text)
  }
}

export function useEmbedTheme() {
  function onMessage(event: MessageEvent) {
    if (event.data?.type === 'FLOWTALI_THEME' && event.data.appearance) {
      applyAppearance(event.data.appearance)
    }
  }

  onMounted(() => {
    window.addEventListener('message', onMessage)
    // Signal to the parent SDK that the embed is ready to receive theme.
    window.parent.postMessage({ type: 'FLOWTALI_READY' }, '*')
  })

  onUnmounted(() => {
    window.removeEventListener('message', onMessage)
  })
}
