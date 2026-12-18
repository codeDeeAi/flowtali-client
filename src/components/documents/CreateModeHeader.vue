<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import type { CreateMode } from '@/composables/useCreateMode'

defineProps<{ title: string; subtitle: string; backRoute: string }>()
const mode = defineModel<CreateMode>({ required: true })

const { t } = useI18n()
const router = useRouter()
</script>

<template>
  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
    <div class="flex items-start gap-3">
      <button
        type="button" @click="router.push({ name: backRoute })"
        class="w-11 h-11 -ml-2 shrink-0 grid place-items-center rounded-full text-gray-700 hover:text-gray-1000 hover:bg-gray-300 transition-colors"
        :aria-label="t('quickCreate.back')"
      >
        <Icon icon="lucide:arrow-left" class="w-5 h-5" />
      </button>
      <div>
        <h1 class="page-title">{{ title }}</h1>
        <p class="page-subtitle">{{ subtitle }}</p>
      </div>
    </div>

    <div role="tablist" class="inline-flex gap-1 p-1 bg-bg-200 rounded-full self-start sm:self-auto">
      <button
        v-for="opt in (['quick', 'full'] as const)" :key="opt"
        role="tab" :aria-selected="mode === opt" type="button"
        @click="mode = opt"
        :class="['min-h-11 px-4 text-base font-bold rounded-full text-gray-1000 transition-colors',
          mode === opt ? 'bg-gray-100' : 'hover:bg-gray-400']"
      >
        {{ t(`quickCreate.mode.${opt}`) }}
      </button>
    </div>
  </div>
</template>
