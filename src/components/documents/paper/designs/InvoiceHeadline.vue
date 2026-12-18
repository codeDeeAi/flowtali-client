<script setup lang="ts">
/** Headline: the amount is the page. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { fitText, short, type PaperDoc } from '../model'
import PaperBanks from '../PaperBanks.vue'
import PaperFoot from '../PaperFoot.vue'
import PaperQr from '../PaperQr.vue'
import PaperSign from '../PaperSign.vue'
import PaperTotals from '../PaperTotals.vue'

const props = defineProps<{ doc: PaperDoc }>()
const { t } = useI18n()
const amount = computed(() => short(props.doc.total))
const lead = computed(() => [t('document.forWhom', { name: who.value }), props.doc.due ? t('document.payBy', { date: props.doc.due }) : ''].filter(Boolean).join(' '))
const who = computed(() => [props.doc.to.name, props.doc.to.company].filter(Boolean).join(', '))
</script>

<template>
  <div v-if="doc.topBar" class="top-bar"></div>
  <header class="row between mid"><div class="row mid"><img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo"><b class="name">{{ doc.from.name }}</b></div><span>{{ t('document.invoiceWord') }} {{ doc.number }}<template v-if="doc.issued">, {{ doc.issued }}</template></span></header>
  <h1 :style="{ fontSize: `${fitText(amount, 682, 320, 0.385)}px` }">{{ amount }}</h1>
  <p class="lead">{{ lead }}</p>
  <div class="column">
    <div v-for="(l, i) in doc.lines" :key="i" class="line">
      <span><b>{{ l.title }}</b><span v-if="l.detail" class="pre mut">{{ l.detail }}</span><span v-if="l.qty !== '1'" class="mut">{{ t('document.qtyAtRate', { qty: l.qty, rate: l.rate }) }}</span></span><span class="num">{{ l.amount }}</span>
    </div>
    <PaperTotals :doc="doc" />
    <p v-if="doc.notes" class="notes pre">{{ doc.notes }}</p>
  </div>
  <div class="bottom">
    <PaperSign :doc="doc" />
    <div class="end-grid">
      <a v-if="doc.payUrl" :href="doc.payUrl" target="_blank" rel="noopener" :aria-label="t('document.payNow')"><PaperQr :value="doc.payUrl" :size="104" :label="t('document.scanToPay')" /><span>{{ t('document.scanToPay') }}</span></a>
      <PaperBanks :doc="doc" stack />
      <p><b>{{ doc.from.name }}</b><br><span class="pre">{{ doc.from.address }}</span><template v-for="c in [doc.from.email, doc.from.phone, doc.from.website].filter(Boolean)" :key="c"><br>{{ c }}</template><template v-if="doc.po"><br>{{ t('document.poNumber') }} {{ doc.po }}</template></p>
    </div>
    <PaperFoot :doc="doc" />
  </div>
</template>
