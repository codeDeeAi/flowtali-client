<script setup lang="ts">
/** The document as it will look, lying on the desk next to the form. */
import { useI18n } from 'vue-i18n'
import DesignPicker from './paper/DesignPicker.vue'
import type { DocKind } from './paper/designs'

defineProps<{ kind: DocKind; brandColours?: string[]; canRestyle?: boolean }>()
const design = defineModel<string>('design', { required: true })
const accent = defineModel<string>('accent', { required: true })
const { t } = useI18n()
</script>

<template>
  <section class="desk rounded-xl p-4 sm:p-6 lg:sticky lg:top-4" aria-labelledby="preview-title">
    <div class="mb-4 flex items-center justify-between gap-3 min-h-11">
      <h2 id="preview-title" class="text-lg font-bold">{{ t('quickCreate.preview') }}</h2>
      <DesignPicker v-if="canRestyle" v-model:design="design" v-model:accent="accent" :kind="kind" :brand-colours="brandColours" compact />
    </div>
    <div :class="design === 'till' ? 'max-w-[340px] mx-auto' : ''"><slot /></div>
  </section>
</template>
