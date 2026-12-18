<script setup lang="ts">
/** Scan to pay. The link is spelled out too, for people reading on a phone. */
import { useI18n } from 'vue-i18n'
import type { PaperDoc } from './model'
import PaperQr from './PaperQr.vue'

withDefaults(defineProps<{ doc: PaperDoc; size?: number }>(), { size: 76 })
const { t } = useI18n()
</script>

<template>
  <div v-if="doc.payUrl" class="pay">
    <a :href="doc.payUrl" target="_blank" rel="noopener" :aria-label="t('document.payNow')"><PaperQr :value="doc.payUrl" :size="size" :label="t('document.scanToPay')" /></a>
    <div>
      <b>{{ t('document.scanToPay') }}</b>
      <span>{{ t('document.scanHint') }}</span>
      <a :href="doc.payUrl" target="_blank" rel="noopener">{{ doc.payUrl.replace(/^https?:\/\//, '') }}</a>
    </div>
  </div>
</template>
