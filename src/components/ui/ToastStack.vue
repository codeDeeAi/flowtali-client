<script setup lang="ts">
/** Short messages in the corner. Lives outside the app root so open dialogs don't switch it off. */
import { useI18n } from 'vue-i18n'
import { toasts } from '@/composables/notification'
import ToastItem from './ToastItem.vue'

const { t } = useI18n()
</script>

<template>
  <Teleport to="body">
    <section class="stack" :aria-label="t('common.toast.region')" aria-live="polite" aria-relevant="additions text">
      <TransitionGroup name="toast"><ToastItem v-for="toast in toasts" :key="toast.id" :toast="toast" /></TransitionGroup>
    </section>
  </Teleport>
</template>

<style scoped>
.stack {
  position: fixed;
  z-index: 10000;
  top: calc(72px + env(safe-area-inset-top, 0px));
  right: 16px;
  width: min(400px, calc(100vw - 32px));
  display: grid;
  gap: 8px;
  pointer-events: none;
}
.toast-enter-active, .toast-move { transition: transform 0.22s ease-out, opacity 0.22s ease-out; }
.toast-leave-active { position: absolute; width: 100%; transition: opacity 0.15s ease-in; }
.toast-enter-from { transform: translateY(-12px); opacity: 0; }
.toast-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .toast-enter-from { transform: none; }
  .toast-move { transition: none; }
}
</style>
