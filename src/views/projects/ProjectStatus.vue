<script setup lang="ts">
/** A project's state in words, with a mark so colour is never the only cue. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'

const props = defineProps<{ status: string }>()
const { t } = useI18n()
const MARK: Record<string, string> = {
  draft: 'lucide:pencil', active: 'lucide:play', on_hold: 'lucide:pause', completed: 'lucide:check', cancelled: 'lucide:ban',
}
const quiet = computed(() => ['draft', 'cancelled'].includes(props.status))
</script>

<template>
  <span class="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap" :class="{ 'text-gray-700': quiet }">
    <Icon :icon="MARK[status] ?? 'lucide:circle'" class="w-[18px] h-[18px] shrink-0" aria-hidden="true" />{{ t(`projects.status.${status}`) }}
  </span>
</template>
