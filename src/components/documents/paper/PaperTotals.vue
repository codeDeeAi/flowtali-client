<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { PaperDoc } from './model'

withDefaults(defineProps<{ doc: PaperDoc; hideTotal?: boolean }>(), { hideTotal: false })
const { t } = useI18n()
</script>

<template>
  <dl class="totals">
    <div v-for="(s, i) in doc.sums" :key="i"><dt>{{ s.label }}</dt><dd>{{ s.value }}</dd></div>
    <div v-if="!hideTotal" class="grand">
      <dt>{{ t('document.total') }}</dt><dd>{{ doc.total }}</dd>
    </div>
    <template v-if="doc.kind === 'receipt' && doc.receivedValue !== doc.totalValue">
      <div v-if="doc.earlierValue > 0"><dt>{{ t('document.paidEarlier') }}</dt><dd>{{ doc.earlier }}</dd></div>
      <div class="strong"><dt>{{ t('document.thisPayment') }}</dt><dd>{{ doc.received }}</dd></div>
    </template>
    <div v-if="doc.kind === 'receipt' && doc.balanceValue > 0" class="strong"><dt>{{ t('document.stillToPay') }}</dt><dd>{{ doc.balance }}</dd></div>
  </dl>
</template>
