<script setup lang="ts">
/** Export form: a ruled commercial invoice, with what customs asks for. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { fitText, type PaperDoc } from '../model'
import { amountInWords } from '../words'
import PaperBanks from '../PaperBanks.vue'
import PaperFoot from '../PaperFoot.vue'
import PaperPay from '../PaperPay.vue'
import PaperSign from '../PaperSign.vue'

const props = defineProps<{ doc: PaperDoc }>()
const { t, locale } = useI18n()
const d = computed(() => props.doc.details)
const words = computed(() => amountInWords(props.doc.totalValue, props.doc.currency, locale.value))
const weight = (n: number) => n.toLocaleString(locale.value, { maximumFractionDigits: 2 })
const net = computed(() => props.doc.lines.reduce((s, l) => s + l.weight, 0))
const boxes = computed(() => [
  ['number', props.doc.number], ['date', props.doc.issued], ['poNumber', props.doc.po], ['due', props.doc.due],
  ['permit', d.value.permit], ['madeIn', d.value.origin], ['goingTo', d.value.destination], ['deliveryTerms', d.value.delivery_terms],
  ['loadedAt', d.value.loaded_at], ['unloadedAt', d.value.unloaded_at], ['carriedBy', d.value.carried_by], ['paymentTerms', props.doc.terms],
].filter((b): b is [string, string] => !!b[1]))
</script>

<template>
  <div v-if="doc.topBar" class="top-bar"></div>
  <h1>{{ t('document.commercialInvoice') }}</h1>
  <div class="form">
    <div class="box half exporter"><div><span class="cap">{{ t('document.exporter') }}</span><b>{{ doc.from.name }}</b><br><span class="pre">{{ doc.from.address }}</span><template v-for="c in [doc.from.email, doc.from.phone].filter(Boolean)" :key="c"><br>{{ c }}</template></div><img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo"></div>
    <div class="box half"><span class="cap">{{ t('document.billTo') }}</span><b>{{ doc.to.company || doc.to.name }}</b><template v-if="doc.to.company"><br>{{ doc.to.name }}</template><br><span class="pre">{{ doc.to.address }}</span><template v-if="d.ship_to"><span class="cap second">{{ t('document.sendTo') }}</span><span class="pre">{{ d.ship_to }}</span></template></div>
    <div v-for="[k, v] in boxes" :key="k" class="box"><span class="cap">{{ t(`document.${k}`) }}</span><b>{{ v }}</b></div>
  </div>
  <table class="lines">
    <thead><tr><th scope="col" class="w13">{{ t('document.marks') }}</th><th scope="col">{{ t('document.goods') }}</th><th scope="col" class="w12">{{ t('document.customsCode') }}</th><th scope="col" class="num w10">{{ t('document.table.qty') }}</th><th scope="col" class="num w10">{{ t('document.netKg') }}</th><th scope="col" class="num w14">{{ t('document.each') }}</th><th scope="col" class="num w15">{{ t('document.table.amount') }}</th></tr></thead>
    <tbody><tr v-for="(l, i) in doc.lines" :key="i"><td>{{ l.marks }}</td><td><b>{{ l.title }}</b><span v-if="l.detail" class="detail">{{ l.detail }}</span></td><td>{{ l.code }}</td><td class="num">{{ l.qty }}</td><td class="num">{{ l.weight ? weight(l.weight) : '' }}</td><td class="num">{{ l.rate }}</td><td class="num">{{ l.amount }}</td></tr><tr class="fill" aria-hidden="true"><td v-for="n in 7" :key="n"></td></tr></tbody>
  </table>
  <div class="form">
    <div v-if="net" class="box"><span class="cap">{{ t('document.netWeight') }}</span><b>{{ weight(net) }} kg</b></div>
    <div v-if="d.gross_weight" class="box"><span class="cap">{{ t('document.grossWeight') }}</span><b>{{ d.gross_weight }}</b></div>
    <dl v-if="doc.sums.length" class="box half totals"><div v-for="(s, i) in doc.sums" :key="i"><dt>{{ s.label }}</dt><dd>{{ s.value }}</dd></div></dl>
    <div class="box half"><span class="cap">{{ t('document.totalInWords') }}</span>{{ words }}</div>
    <div class="box half sum"><span>{{ t('document.total') }}, {{ doc.currency }}</span><b :style="{ fontSize: `${fitText(doc.total, 190, 25, 0.5)}px` }">{{ doc.total }}</b></div>
    <div class="box full">{{ t('document.declaration') }}<p v-if="doc.notes" class="pre">{{ doc.notes }}</p></div>
    <div v-if="doc.banks.length || doc.links.length" class="box half"><PaperBanks :doc="doc" /></div>
    <div class="box half"><span class="cap">{{ t('document.signedFor', { name: doc.from.name }) }}</span><div class="room"><PaperSign :doc="doc" /></div></div>
  </div>
  <div class="bottom"><PaperPay :doc="doc" :size="72" /><PaperFoot :doc="doc" /></div>
</template>
