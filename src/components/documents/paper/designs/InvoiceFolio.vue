<script setup lang="ts">
/** Folio: a guest's bill, one day after another, with a running balance. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { PaperDoc } from '../model'
import { ledger } from './ledger'
import PaperBanks from '../PaperBanks.vue'
import PaperFoot from '../PaperFoot.vue'
import PaperParty from '../PaperParty.vue'
import PaperPay from '../PaperPay.vue'
import PaperSign from '../PaperSign.vue'
import PaperTotals from '../PaperTotals.vue'

const props = defineProps<{ doc: PaperDoc }>()
const { t } = useI18n()
const account = computed(() => ledger(props.doc, t('document.paymentThanks')))
const days = computed(() => {
  const out: { date: string; rows: typeof account.value.rows }[] = []
  for (const r of account.value.rows) {
    let day = out[out.length - 1]
    if (day?.date !== r.date) out.push(day = { date: r.date, rows: [] })
    day.rows.push(r)
  }
  return out
})
const stay = computed(() => [
  [t('document.arrived'), props.doc.day(props.doc.details.arrived)],
  [t('document.left'), props.doc.day(props.doc.details.left)],
  [t('document.room'), props.doc.details.room],
  [t('document.issued'), props.doc.issued],
  [t('document.due'), props.doc.due],
].filter((r): r is [string, string] => !!r[1]))
</script>

<template>
  <div v-if="doc.topBar" class="top-bar"></div>
  <header class="center"><img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo"><p class="name">{{ doc.from.name }}</p><p>{{ [doc.from.address.replace(/\n/g, ', '), doc.from.email, doc.from.phone, doc.from.website].filter(Boolean).join(', ') }}</p></header>
  <div class="guest">
    <div><h1>{{ t('document.invoiceWord') }} {{ doc.number }}</h1><PaperParty :doc="doc" :contact="false" /></div>
    <dl><div v-for="[k, v] in stay" :key="k"><dt>{{ k }}</dt><dd>{{ v }}</dd></div></dl>
  </div>
  <table class="lines">
    <thead><tr><th scope="col">{{ t('document.dayAndService') }}</th><th scope="col" class="num c">{{ t('document.charge') }}</th><th scope="col" class="num c">{{ t('document.paid') }}</th><th scope="col" class="num c">{{ t('document.balance') }}</th></tr></thead>
    <tbody v-for="(d, i) in days" :key="i">
      <tr v-if="d.date"><th scope="rowgroup" colspan="4" class="day">{{ doc.day(d.date, true) }}</th></tr>
      <tr v-for="(r, n) in d.rows" :key="n"><td class="what">{{ r.title }}<span v-if="r.detail" class="detail">{{ r.detail }}</span></td><td class="num">{{ r.charge }}</td><td class="num">{{ r.paid }}</td><td class="num">{{ r.balance }}</td></tr>
    </tbody>
  </table>
  <div class="close-up">
    <p class="notes pre">{{ doc.notes }}</p>
    <div class="sums"><PaperTotals :doc="doc" /><dl v-if="account.paidValue" class="totals"><div><dt>{{ t('document.paid') }}</dt><dd>{{ account.paid }}</dd></div><div class="grand"><dt>{{ t('document.stillToPay') }}</dt><dd>{{ account.owed }}</dd></div></dl></div>
  </div>
  <div class="bottom">
    <div class="row between end"><PaperBanks :doc="doc" /><PaperSign v-if="doc.signature || doc.seal" :doc="doc" /><div v-else class="guest-sign">{{ t('document.guestSignature') }}</div></div>
    <PaperPay v-if="!account.paidValue" :doc="doc" :size="80" /><PaperFoot :doc="doc" />
  </div>
</template>
