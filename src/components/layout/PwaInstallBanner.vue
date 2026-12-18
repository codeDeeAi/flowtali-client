<script setup lang="ts">
/** Suggests installing Flowtali, and on iPhone and iPad shows how. */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { isInAppBrowser, usePwaInstall } from '@/composables/usePwaInstall'
import { layouts } from '@/types/layout'
import AppDialog from '@/components/ui/AppDialog.vue'
import FlowtaliLogo from '@/components/ui/FlowtaliLogo.vue'

const { t } = useI18n()
const route = useRoute()
const { shouldSuggest, showingSteps, install, dismiss } = usePwaInstall()

const inApp = computed(() => route.meta.layout === layouts.App)
// Never to someone's client, who is only here to read or pay an invoice.
const ours = computed(() => inApp.value || route.name === 'home')
const wrongBrowser = isInAppBrowser()

const ready = ref(false)
let timer: ReturnType<typeof setTimeout>
onMounted(() => { timer = setTimeout(() => (ready.value = true), 3000) })
onBeforeUnmount(() => clearTimeout(timer))

const STEPS = [['share', 'lucide:share'], ['add', 'lucide:square-plus'], ['confirm', 'lucide:check']] as const
function done() {
  showingSteps.value = false
  dismiss()
}
</script>

<template>
  <Transition name="rise">
    <aside
      v-if="shouldSuggest && ready && ours && !showingSteps" :aria-label="t('app.install.title')"
      class="above-bar fixed inset-x-4 z-40 max-w-md mx-auto flex items-center gap-3 p-3 pl-4 bg-gray-100 border border-gray-500 rounded-xl shadow-2xl text-gray-1000"
      :class="{ 'has-bar': inApp }"
    >
      <FlowtaliLogo variant="icon" :size="36" />
      <div class="flex-1 min-w-0 leading-snug"><p class="text-base font-bold">{{ t('app.install.title') }}</p><p class="text-sm text-gray-700">{{ t('app.install.text') }}</p></div>
      <button type="button" class="btn-primary" @click="install">{{ t('app.install.action') }}</button>
      <button type="button" class="-ml-1 grid place-items-center w-11 h-11 shrink-0 rounded-full hover:bg-gray-300" :aria-label="t('app.install.dismiss')" @click="dismiss"><Icon icon="lucide:x" class="w-5 h-5" aria-hidden="true" /></button>
    </aside>
  </Transition>

  <AppDialog v-model="showingSteps" :title="t('app.install.title')" :text="t(wrongBrowser ? 'app.install.openSafari' : 'app.install.stepsIntro')" @submit="done">
    <ol v-if="!wrongBrowser" class="grid gap-4">
      <li v-for="[key, icon] in STEPS" :key="key" class="flex items-start gap-3.5 text-base">
        <span class="grid place-items-center w-11 h-11 shrink-0 rounded-lg bg-gray-400" aria-hidden="true"><Icon :icon="icon" class="w-5 h-5" /></span>
        <span><b class="block">{{ t(`app.install.steps.${key}.title`) }}</b><span class="text-gray-700">{{ t(`app.install.steps.${key}.text`) }}</span></span>
      </li>
    </ol>
    <p v-if="!wrongBrowser" class="mt-5 text-base text-gray-700">{{ t('app.install.signInAgain') }}</p>
    <template #actions><button type="submit" class="btn-primary">{{ t('app.install.done') }}</button></template>
  </AppDialog>
</template>

<style scoped>
.rise-enter-active { transition: transform 0.25s ease-out, opacity 0.25s ease-out; }
.rise-leave-active { transition: opacity 0.15s ease-in; }
.rise-enter-from { transform: translateY(16px); opacity: 0; }
.rise-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) { .rise-enter-from { transform: none; } }
</style>
