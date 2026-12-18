<script setup lang="ts">
/** Rent card: this month's receipt, with the year around it. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { PaperDoc } from '../model'
import PaperFoot from '../PaperFoot.vue'
import PaperSign from '../PaperSign.vue'
import PaperTotals from '../PaperTotals.vue'

const props = defineProps<{ doc: PaperDoc }>()
const { t, locale } = useI18n()
const shift = (month: string, by: number) => {
  const [y, m] = month.split('-').map(Number) as [number, number]
  const d = new Date(y, m - 1 + by, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
const name = (month: string, style: 'short' | 'long') => {
  const [y, m] = month.split('-').map(Number) as [number, number]
  return new Date(y, m - 1, 1).toLocaleDateString(locale.value, { month: style, year: 'numeric' })
}
const now = computed(() => props.doc.details.rent_month || props.doc.paidIso.slice(0, 7))
/** Twelve months, always including the one being paid. */
const first = computed(() => {
  const from = props.doc.details.card_from || `${now.value.slice(0, 4)}-01`
  return from > now.value || shift(from, 11) < now.value ? shift(now.value, -11) : from
})
const months = computed(() => Array.from({ length: 12 }, (_, i) => {
  const key = shift(first.value, i)
  const earlier = props.doc.rentMonths.filter(m => m.month === key && m.currency === props.doc.currency)
  const current = key === now.value
  const value = earlier.reduce((s, m) => s + m.amount, 0) + (current ? props.doc.receivedValue : 0)
  const day = current ? props.doc.paidIso : earlier[earlier.length - 1]?.paid_at ?? ''
  return { key, label: name(key, 'short'), current, value, paid: value ? props.doc.money(value) : '', on: value ? props.doc.shortDay(day) : '' }
}))
const total = computed(() => props.doc.money(months.value.reduce((s, m) => s + m.value, 0)))
const home = computed(() => props.doc.details.rent_home || props.doc.lines[0]?.title || '')
const itemised = computed(() => props.doc.lines.length > 1 || props.doc.sums.length > 0)
</script>

<template>
  <div v-if="doc.topBar" class="top-bar"></div>
  <header class="row between top">
    <div><h1>{{ t('document.rentReceipt') }}</h1>{{ t('document.rentFor', { number: doc.number, month: now ? name(now, 'long') : '' }) }}</div>
    <div class="row top"><span class="right"><b>{{ doc.from.name }}</b><template v-for="c in [doc.from.email, doc.from.phone].filter(Boolean)" :key="c"><br>{{ c }}</template></span><img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo"></div>
  </header>
  <i18n-t keypath="document.rentReceived" tag="p" scope="global" class="sentence"><template #name><b>{{ doc.to.name }}</b></template><template #amount><b class="money">{{ doc.received }}</b></template><template #home>{{ home }}</template><template #date>{{ doc.paidOn }}</template></i18n-t>
  <div class="year"><div v-for="m in months" :key="m.key" :class="{ now: m.current, paid: m.value }"><b>{{ m.label }}</b><span v-if="m.paid">{{ m.paid }}<br>{{ t('document.paidOnDay', { date: m.on }) }}</span></div></div>
  <div class="row between end last">
    <div class="side"><PaperTotals v-if="itemised" :doc="doc" /><dl class="totals">
      <div v-if="!itemised && doc.balanceValue > 0"><dt>{{ t('document.stillToPay') }}</dt><dd>{{ doc.balance }}</dd></div>
      <div><dt>{{ t('document.paidOnCard') }}</dt><dd>{{ total }}</dd></div>
      <div v-if="doc.method"><dt>{{ t('document.paidBy') }}</dt><dd>{{ doc.method }}</dd></div>
      <div v-if="doc.reference"><dt>{{ t('document.reference') }}</dt><dd>{{ doc.reference }}</dd></div>
    </dl></div>
    <PaperSign v-if="doc.signature || doc.seal" :doc="doc" :label="t('document.forLandlord')" :seal-size="100" /><div v-else class="landlord">{{ t('document.forLandlord') }}</div>
  </div>
  <p v-if="doc.notes" class="pre small note">{{ doc.notes }}</p><PaperFoot :doc="doc" />
</template>
