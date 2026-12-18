<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { useI18n } from 'vue-i18n'
import { useNetworkStatus } from '@/composables/useNetworkStatus'

const { t } = useI18n()

const { isOnline, justReconnected } = useNetworkStatus()
</script>

<template>
  <Transition
    enter-active-class="transition duration-300 ease-out"
    enter-from-class="-translate-y-full opacity-0"
    enter-to-class="translate-y-0 opacity-100"
    leave-active-class="transition duration-200 ease-in"
    leave-from-class="translate-y-0 opacity-100"
    leave-to-class="-translate-y-full opacity-0"
  >
    <!-- Offline -->
    <div
      v-if="!isOnline"
      class="fixed top-0 inset-x-0 z-[9999] flex items-center justify-center gap-2 px-4 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top,0px))] bg-gray-100 border-b border-red-500/30 text-red-400 text-sm font-semibold"
      role="status"
      aria-live="assertive"
    >
      <Icon icon="lucide:wifi-off" class="w-3.5 h-3.5 shrink-0" />
      <span>{{ t('app.online.offline') }}</span>
    </div>

    <!-- Just reconnected -->
    <div
      v-else-if="justReconnected"
      class="fixed top-0 inset-x-0 z-[9999] flex items-center justify-center gap-2 px-4 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top,0px))] bg-gray-100 border-b border-green-500/30 text-green-400 text-sm font-semibold"
      role="status"
      aria-live="polite"
    >
      <Icon icon="lucide:wifi" class="w-3.5 h-3.5 shrink-0" />
      <span>{{ t('app.online.back') }}</span>
    </div>
  </Transition>
</template>
