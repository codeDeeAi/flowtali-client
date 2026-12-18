<script setup lang="ts">
/** Frame around a shared document: paper lying on the desk, nothing else. */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import FlowtaliLogo from '@/components/ui/FlowtaliLogo.vue'

defineProps<{ state: 'loading' | 'invalid' | 'locked' | 'ready'; checking?: boolean; codeError?: string }>()
const emit = defineEmits<{ unlock: [code: string] }>()
const { t } = useI18n()
const code = ref('')
const print = () => window.print()
</script>

<template>
  <div class="desk min-h-screen flex flex-col">
    <header class="no-print px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
      <a href="https://flowtali.com" class="min-h-11 flex items-center"><FlowtaliLogo :size="26" theme="on-desk" /></a>
      <div v-if="state === 'ready'" class="flex items-center gap-2">
        <slot name="action" />
        <button type="button" class="quiet" @click="print"><Icon icon="lucide:printer" class="w-5 h-5" aria-hidden="true" /> {{ t('share.print') }}</button>
      </div>
    </header>

    <div v-if="state === 'loading'" class="flex-1 grid place-items-center" role="status">
      <Icon icon="lucide:loader-2" class="w-7 h-7 animate-spin" aria-hidden="true" /><span class="sr-only">{{ t('share.loading') }}</span>
    </div>

    <main v-else-if="state === 'invalid'" class="flex-1 grid place-items-center p-6">
      <div class="max-w-md">
        <h1 class="text-4xl font-extrabold tracking-tight">{{ t('share.missingTitle') }}</h1>
        <p class="mt-3 text-lg">{{ t('share.missingBody') }}</p>
      </div>
    </main>

    <main v-else-if="state === 'locked'" class="flex-1 grid place-items-center p-5">
      <form class="paper w-full max-w-md bg-white p-7 sm:p-9" @submit.prevent="emit('unlock', code.trim())">
        <h1 class="text-3xl font-extrabold tracking-tight">{{ t('share.lockedTitle') }}</h1>
        <p class="mt-2 mb-6 text-base">{{ t('share.lockedBody') }}</p>
        <label for="share-code" class="block mb-1.5 text-base font-bold">{{ t('share.code') }}</label>
        <input id="share-code" v-model="code" type="text" autocomplete="off" autocapitalize="characters" required class="field font-mono" :aria-invalid="!!codeError" aria-describedby="share-code-error" />
        <p id="share-code-error" role="alert" class="mt-1.5 mb-3 min-h-6 text-base font-semibold text-[#b3142f]">{{ codeError }}</p>
        <button type="submit" class="open" :disabled="checking || !code.trim()">{{ checking ? t('share.checking') : t('share.open') }}</button>
      </form>
    </main>

    <main v-else class="flex-1 px-4 pt-2 pb-10 sm:pt-6 flex flex-col items-center">
      <slot />
    </main>

    <p class="no-print px-6 pb-6 text-center text-sm">{{ t('share.footer') }}</p>
  </div>
</template>

<style scoped>
.quiet { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 14px; border-radius: var(--radius-full); font-size: 16px; font-weight: 600; transition: background-color 0.15s; }
.quiet:hover { background: #15573f; }
.desk :focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
.paper :focus-visible { outline-color: #0b3b2a; }
.paper { color: #08251b; border-radius: 2px; }
.field { width: 100%; min-height: 50px; padding: 8px 14px; border: 1.5px solid #08251b; border-radius: var(--radius-field); background: #fff; color: #08251b; font-size: 17px; }
.open { width: 100%; min-height: 50px; border-radius: var(--radius-full); background: #0b3b2a; color: #fff; font-size: 17px; font-weight: 700; }
.open:hover:not(:disabled) { background: #15573f; }
.open:disabled { opacity: 0.6; }
@media print { .desk { background: none; } main { padding: 0 !important; } }
</style>
