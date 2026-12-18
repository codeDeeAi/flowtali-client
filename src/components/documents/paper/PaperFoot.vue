<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { PaperDoc } from './model'

defineProps<{ doc: PaperDoc }>()
const { t } = useI18n()
</script>

<template>
  <footer v-if="doc.footer || doc.tag || (doc.footerLine && doc.from.website)" class="foot" :class="{ ruled: doc.footerLine }">
    <span>{{ doc.footer || (doc.footerLine ? doc.from.website : '') }}</span>
    <span v-if="doc.tag">{{ t('document.generatedShort') }}</span>
  </footer>
</template>
