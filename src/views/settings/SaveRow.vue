<script setup lang="ts">
/** The save button of a settings form, with what happened next to it. */
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'

defineProps<{ label: string; saving: boolean; saved: boolean; failed: boolean }>()
const { t } = useI18n()
</script>

<template>
  <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
    <button type="submit" class="btn-primary" :disabled="saving">{{ saving ? t('settings.saving') : label }}</button>
    <p role="status" class="text-base font-semibold">
      <span v-if="saved" class="inline-flex items-center gap-2"><Icon icon="lucide:check" class="w-5 h-5" aria-hidden="true" />{{ t('settings.general.saved') }}</span>
      <span v-else-if="failed" class="text-[var(--color-late)]">{{ t('settings.saveFailed') }}</span>
    </p>
  </div>
</template>
