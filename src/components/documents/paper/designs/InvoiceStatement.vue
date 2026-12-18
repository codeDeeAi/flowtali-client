<script setup lang="ts">
/** Statement: a customer's dated charges on one page, with a slip to send back. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { fitText, type PaperDoc } from '../model'
import { ledger } from './ledger'
import PaperFoot from '../PaperFoot.vue'
import PaperBanks from '../PaperBanks.vue'
import PaperQr from '../PaperQr.vue'
import PaperParty from '../PaperParty.vue'
import PaperSign from '../PaperSign.vue'
import PaperTotals from '../PaperTotals.vue'

const props = defineProps<{ doc: PaperDoc }>()
const { t } = useI18n()
const d = computed(() => props.doc.details)
const account = computed(() => ledger(props.doc, t('document.paymentThanks')))
const period = computed(() => (d.value.period_from && d.value.period_to
  ? t('document.periodFromTo', { from: props.doc.day(d.value.period_from), to: props.doc.day(d.value.period_to) }) : props.doc.issued))
</script>

<template>
  <div v-if="doc.topBar" class="top-bar"></div>
  <div class="upper">
    <header class="row between top">
      <div class="brand"><img v-if="doc.from.logo" :src="doc.from.logo" alt=""><div><b class="name">{{ doc.from.name }}</b><br><span class="pre">{{ doc.from.address }}</span><template v-for="c in [doc.from.email, doc.from.phone].filter(Boolean)" :key="c"><br>{{ c }}</template></div></div>
      <div class="title"><h1>{{ t('document.statementTitle') }}</h1>{{ period }}</div>
    </header>
    <div class="row between who">
      <PaperParty :doc="doc" :contact="false" />
      <dl class="facts">
        <div><dt>{{ t('document.invoiceWord') }}</dt><dd>{{ doc.number }}</dd></div>
        <div v-if="d.account"><dt>{{ t('document.account') }}</dt><dd>{{ d.account }}</dd></div>
        <div v-if="doc.po"><dt>{{ t('document.poNumber') }}</dt><dd>{{ doc.po }}</dd></div>
        <div v-if="doc.due"><dt>{{ t('document.due') }}</dt><dd>{{ doc.due }}</dd></div>
      </dl>
    </div>
    <table class="lines">
      <thead><tr><th scope="col" class="c-date">{{ t('document.date') }}</th><th scope="col">{{ t('document.table.description') }}</th><th scope="col" class="num c">{{ t('document.charged') }}</th><th scope="col" class="num c">{{ t('document.paid') }}</th><th scope="col" class="num c">{{ t('document.balance') }}</th></tr></thead>
      <tbody><tr v-for="(r, i) in account.rows" :key="i"><td>{{ doc.shortDay(r.date) }}</td><td><b>{{ r.title }}</b><span v-if="r.detail" class="detail">{{ r.detail }}</span></td><td class="num">{{ r.charge }}</td><td class="num">{{ r.paid }}</td><td class="num">{{ r.balance }}</td></tr></tbody>
    </table>
    <div class="row between after"><p class="notes pre">{{ doc.notes }}</p><div v-if="doc.sums.length" class="sums"><PaperTotals :doc="doc" /></div></div>
    <div class="owed">
      <div><span>{{ t('document.total') }}</span><b>{{ doc.total }}</b></div>
      <div v-if="account.paidValue"><span>{{ t('document.paid') }}</span><b>{{ account.paid }}</b></div>
      <div class="last"><span>{{ t('document.totalOwed') }}</span><b :style="{ fontSize: `${fitText(account.owed, 190, 26, 0.58)}px` }">{{ account.owed }}</b></div>
    </div>
    <PaperSign :doc="doc" /><PaperFoot :doc="doc" />
  </div>
  <div class="bottom slip">
    <p class="small mut">{{ t('document.slip') }}</p>
    <div class="slip-grid">
      <div><b>{{ doc.to.company || doc.to.name }}</b><br>{{ t('document.invoiceWord') }} {{ doc.number }}<template v-if="d.account"><br>{{ t('document.account') }} {{ d.account }}</template><a v-if="doc.payUrl && !account.paidValue" :href="doc.payUrl" target="_blank" rel="noopener" :aria-label="t('document.payNow')"><PaperQr :value="doc.payUrl" :size="84" :label="t('document.scanToPay')" /></a></div>
      <div><b>{{ t('document.iAmPaying') }}</b><p class="tick"><i></i><span>{{ t('document.fullAmount') }}</span><span>{{ account.owed }}</span></p><p class="tick"><i></i><span>{{ t('document.otherAmount') }}</span><u></u></p></div>
      <div><b>{{ t('document.payTo') }}</b><br>{{ doc.from.name }}<PaperBanks :doc="doc" stack /></div>
    </div>
  </div>
</template>
