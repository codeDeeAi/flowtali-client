<script setup lang="ts">
/** How much of the whole has been paid: earlier, now, and still to come. */
import { useI18n } from 'vue-i18n'
import type { PaperDoc } from './model'

defineProps<{ doc: PaperDoc }>()
const { t } = useI18n()
</script>

<template>
  <div v-if="doc.isPart" class="part" role="img" :aria-label="t('document.partLabel', { paid: doc.received, left: doc.balance })">
    <i v-if="doc.earlierValue > 0" class="was" :style="{ flexGrow: doc.earlierValue }"></i>
    <i class="now" :style="{ flexGrow: doc.receivedValue }"></i>
    <i class="left" :style="{ flexGrow: doc.balanceValue }"></i>
  </div>
</template>
