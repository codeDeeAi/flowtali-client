import { computed } from 'vue'
import { useThemeStore } from '@/stores/theme'

export const CHART_FONT = "'Overpass Variable', sans-serif"

const INK = {
  light: {
    collected: '#00963f', context: '#6f877c', column: '#0b3b2a', ink: '#08251b', muted: '#4c6359', grid: '#dfe7e3',
    tip: '#08251b', tipInk: '#ffffff', surface: '#ffffff', ramp: ['#e6ece9', '#a5dcb9', '#4fb97a', '#00863a', '#06482a'],
  },
  dark: {
    collected: '#00c853', context: '#8aa599', column: '#8aa599', ink: '#e9f5ee', muted: '#9db5a9', grid: '#1f3b30',
    tip: '#e9f5ee', tipInk: '#08251b', surface: '#071711', ramp: ['#15291f', '#14573a', '#14834b', '#1db866', '#8ff0b8'],
  },
} as const

/** Chart colours for the theme in use. Dark is its own set, not an inversion. */
export function useChartInk() {
  const theme = useThemeStore()
  return computed(() => INK[theme.active])
}

/** Tooltip text comes from people's own client names, so it is escaped. */
export const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
export const tipRow = (a: string, b: string) =>
  `<div style="display:flex;justify-content:space-between;gap:24px"><span>${esc(a)}</span><b>${esc(b)}</b></div>`
export const tipHead = (s: string) => `<b>${esc(s)}</b>`
