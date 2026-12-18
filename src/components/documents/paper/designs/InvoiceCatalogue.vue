<script setup lang="ts">
/** Catalogue: what was bought, pictured. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { fitText, type PaperDoc } from '../model'
import PaperBanks from '../PaperBanks.vue'
import PaperFoot from '../PaperFoot.vue'
import PaperParty from '../PaperParty.vue'
import PaperPay from '../PaperPay.vue'
import PaperSign from '../PaperSign.vue'
import PaperTotals from '../PaperTotals.vue'

const props = defineProps<{ doc: PaperDoc }>()
const { t } = useI18n()
/** Long orders get smaller pictures, four to a row. */
const dense = computed(() => props.doc.lines.length > 8)
/** The total takes two places when the row has them. */
const wide = computed(() => dense.value && props.doc.lines.length % 4 !== 3)
</script>

<template>
  <div v-if="doc.topBar" class="top-bar"></div>
  <header class="row between top">
    <div class="row mid"><img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo"><b class="name">{{ doc.from.name }}</b></div>
    <p class="right small"><span class="pre">{{ doc.from.address }}</span><template v-for="c in [doc.from.email, doc.from.phone, doc.from.website].filter(Boolean)" :key="c"><br>{{ c }}</template></p>
  </header>
  <div class="heads">
    <h1>{{ t('document.invoiceWord') }}<br><span>{{ doc.number }}</span></h1>
    <div><span class="mut">{{ t('document.billTo') }}</span><PaperParty :doc="doc" /></div>
    <p>
      <template v-if="doc.issued"><span class="mut">{{ t('document.issued') }}</span> {{ doc.issued }}<br></template>
      <template v-if="doc.po"><span class="mut">{{ t('document.poNumber') }}</span> {{ doc.po }}<br></template>
      <template v-if="doc.due"><span class="mut">{{ t('document.due') }}</span> <b>{{ doc.due }}</b></template>
    </p>
  </div>
  <div class="cards" :class="{ dense }">
    <div v-for="(l, i) in doc.lines" :key="i" class="card">
      <div class="picture"><img v-if="l.image" :src="l.image" alt=""><span v-else aria-hidden="true">{{ l.title.charAt(0).toUpperCase() }}</span></div>
      <p class="row between"><b>{{ l.title }}</b><b class="num">{{ l.amount }}</b></p>
      <p v-if="l.detail" class="mut pre">{{ l.detail }}</p>
      <p class="mut">{{ t('document.qtyAtRate', { qty: l.qty, rate: l.rate }) }}</p>
    </div>
    <div class="card total" :class="{ wide }"><span>{{ t('document.totalToPay') }}</span><b :style="{ fontSize: `${fitText(doc.total, dense && !wide ? 128 : 176, 38, 0.6)}px` }">{{ doc.total }}</b></div>
  </div>
  <div class="row between after"><p class="notes pre">{{ doc.notes }}</p><div class="sums"><PaperTotals :doc="doc" /></div></div>
  <div class="bottom"><div class="row between end"><PaperBanks :doc="doc" /><PaperSign :doc="doc" /></div><PaperPay :doc="doc" :size="80" /><PaperFoot :doc="doc" /></div>
</template>
