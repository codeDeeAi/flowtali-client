<script setup lang="ts">
/** A document's state in words, with a mark so colour is never the only cue. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'

const props = defineProps<{ status: string; late?: boolean }>()
const { t, te } = useI18n()

const key = computed(() => (props.late && props.status === 'sent' ? 'overdue' : props.status))
type Mark = [icon: string, tone: string]
const MARK: Record<string, Mark> = {
  paid: ['lucide:check', 'text-[var(--color-paid)]'],
  overdue: ['lucide:triangle-alert', 'text-[var(--color-late)]'],
  sent: ['lucide:clock', 'text-gray-1000'],
  finalized: ['lucide:check', 'text-gray-1000'],
  draft: ['lucide:pencil', 'text-gray-700'],
  void: ['lucide:ban', 'text-gray-700'],
}
const mark = computed<Mark>(() => MARK[key.value] ?? ['lucide:circle', 'text-gray-700'])
const label = computed(() => (te(`common.status.${key.value}`, 'en') ? t(`common.status.${key.value}`) : key.value))
</script>

<template>
  <span class="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap" :class="mark[1]">
    <Icon :icon="mark[0]" class="w-[18px] h-[18px] shrink-0" aria-hidden="true" />{{ label }}
  </span>
</template>
