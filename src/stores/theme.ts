import { computed, ref, watchEffect } from 'vue'
import { defineStore } from 'pinia'
import 'pinia-plugin-persistedstate'

export type ThemeChoice = 'light' | 'dark' | 'system'

const THEME_COLOR = { light: '#e6ece9', dark: '#10291f' }

/**
 * Light or dark, for the signed-in app only. Public pages (landing, shared
 * documents, the pay page) are always light: they show paper to other people.
 */
export const useThemeStore = defineStore(
  'theme-store',
  () => {
    const choice = ref<ThemeChoice>('system')
    /** Set by App.vue from the active layout. Null means "use the choice". */
    const forced = ref<'light' | 'dark' | null>(null)

    const media = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null
    const systemDark = ref(media?.matches ?? false)
    media?.addEventListener('change', e => { systemDark.value = e.matches })

    const active = computed<'light' | 'dark'>(() => {
      if (forced.value) return forced.value
      if (choice.value === 'system') return systemDark.value ? 'dark' : 'light'
      return choice.value
    })

    const isDark = computed(() => active.value === 'dark')

    watchEffect(() => {
      document.documentElement.dataset.theme = active.value
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[active.value])
    })

    function setTheme(next: ThemeChoice) {
      choice.value = next
    }

    return { choice, forced, active, isDark, setTheme }
  },
  { persist: { pick: ['choice'] } },
)
