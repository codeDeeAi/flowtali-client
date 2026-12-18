<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { PaperDoc } from './model'
import PaperSeal from './PaperSeal.vue'

withDefaults(defineProps<{ doc: PaperDoc; label?: string; sealSize?: number }>(), { label: '', sealSize: 124 })
const { t } = useI18n()
</script>

<template>
  <div v-if="doc.signature || doc.seal" class="sign">
    <PaperSeal v-if="doc.seal" :text="doc.seal.text" :colour="doc.seal.colour" :who="doc.from.name" :date="doc.sealDate" :size="sealSize" />
    <div v-if="doc.signature" class="sign-line">
      <img :src="doc.signature" alt="">
      <span>{{ label || t('document.authorizedSignature') }}</span>
    </div>
  </div>
</template>
