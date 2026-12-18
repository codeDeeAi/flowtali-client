import { computed, ref } from 'vue'

interface BeforeInstallPromptEvent extends Event {
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
  prompt(): Promise<void>
}

const DISMISS_KEY = 'pwa-install-dismissed'
const DISMISS_DAYS = 30

/** iPhone or iPad. An iPad says it is a Mac, but Macs have no touch screen. */
export const isIos = (ua = navigator.userAgent, touch = navigator.maxTouchPoints) =>
  /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1)

/** A browser inside another app (Instagram, Gmail…) can't add to the Home Screen. */
export const isInAppBrowser = (ua = navigator.userAgent) =>
  !/Safari\//.test(ua) || /FBAN|FBAV|Instagram|LinkedInApp|GSA\/|Line\//.test(ua)

const isInstalled = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

function dismissedRecently() {
  const at = Number(localStorage.getItem(DISMISS_KEY))
  return at > 0 && Date.now() - at < DISMISS_DAYS * 864e5
}

// Shared by the banner and the menus. The browser sends its event once and
// early, so listen from the moment this file loads.
const prompt = ref<BeforeInstallPromptEvent | null>(null)
const installed = ref(isInstalled())
const dismissed = ref(dismissedRecently())
const showingSteps = ref(false)

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  prompt.value = e as BeforeInstallPromptEvent
})
window.addEventListener('appinstalled', () => {
  installed.value = true
  prompt.value = null
})

export function usePwaInstall() {
  /** Safari never offers to install, so there we show the steps instead. */
  const needsSteps = isIos()
  const canInstall = computed(() => !installed.value && (needsSteps || prompt.value !== null))
  const shouldSuggest = computed(() => canInstall.value && !dismissed.value)

  async function install() {
    if (needsSteps) {
      showingSteps.value = true
      return
    }
    const event = prompt.value
    if (!event) return
    // The browser lets each event be used only once.
    prompt.value = null
    await event.prompt()
    if ((await event.userChoice).outcome === 'accepted') installed.value = true
  }

  function dismiss() {
    dismissed.value = true
    localStorage.setItem(DISMISS_KEY, Date.now().toString())
  }

  return { canInstall, shouldSuggest, showingSteps, install, dismiss }
}
