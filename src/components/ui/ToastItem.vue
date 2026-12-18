<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { dismissToast, readingTime, type Toast } from '@/composables/notification'

const props = defineProps<{ toast: Toast }>()
const { t } = useI18n()

const ICONS = { success: 'lucide:check', error: 'lucide:x', warning: 'lucide:triangle-alert', info: 'lucide:info' }

// Waits while someone is pointing at it or has tabbed into it.
let timer: ReturnType<typeof setTimeout> | undefined
const hold = () => clearTimeout(timer)
function start() {
  hold()
  timer = setTimeout(() => dismissToast(props.toast.id), readingTime(props.toast))
}
onMounted(start)
watch(() => props.toast.times, start)
onBeforeUnmount(hold)
</script>

<template>
  <div
    class="pointer-events-auto flex items-start gap-3 rounded-xl border border-gray-500 bg-gray-100 p-2 pl-3 text-gray-1000 shadow-popover"
    :role="toast.type === 'error' ? 'alert' : undefined" :data-toast="toast.type"
    @pointerenter="hold" @pointerleave="start" @focusin="hold" @focusout="start"
  >
    <span class="mark" :class="toast.type"><Icon :icon="ICONS[toast.type]" class="w-[18px] h-[18px]" aria-hidden="true" /></span>
    <p class="flex-1 min-w-0 py-2.5 text-base leading-6 font-semibold text-pretty break-words"><span class="sr-only">{{ t(`common.toast.${toast.type}`) }} </span>{{ toast.message }}</p>
    <button type="button" class="grid place-items-center w-11 h-11 shrink-0 rounded-full text-gray-700 hover:bg-gray-300 hover:text-gray-1000" :aria-label="t('common.toast.close')" @click="dismissToast(toast.id)">
      <Icon icon="lucide:x" class="w-5 h-5" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.mark { display: grid; place-items: center; width: 32px; height: 32px; margin: 6px 0; flex-shrink: 0; border-radius: var(--radius-full); background: var(--color-gray-400); }
.success { background: var(--color-green-700); color: var(--color-bg-100); }
.error { background: var(--color-late-bg); color: var(--color-late); }
</style>
