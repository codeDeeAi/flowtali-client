<script setup lang="ts">
/** Stages: part bills against an agreed fee, and how far each stage has got. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { PaperDoc } from '../model'
import PaperBanks from '../PaperBanks.vue'
import PaperFoot from '../PaperFoot.vue'
import PaperParty from '../PaperParty.vue'
import PaperPay from '../PaperPay.vue'
import PaperSign from '../PaperSign.vue'
import PaperTotals from '../PaperTotals.vue'

const props = defineProps<{ doc: PaperDoc }>()
const { t } = useI18n()
const stages = computed(() => props.doc.lines.map(l => {
  const total = l.stageTotal
  const part = (n: number) => Math.min(100, Math.max(0, n / total * 100))
  return { ...l, before: total ? part(l.stageBefore) : 0, now: total ? Math.min(part(l.value), 100 - part(l.stageBefore)) : 0, done: total ? Math.round(part(l.stageBefore + l.value)) : 0 }
}))
const before = computed(() => props.doc.lines.reduce((s, l) => s + l.stageBefore, 0))
const agreed = computed(() => props.doc.lines.reduce((s, l) => s + l.stageTotal, 0))
</script>

<template>
  <div v-if="doc.topBar" class="top-bar"></div>
  <header class="row between mid"><b class="name">{{ doc.from.name }}</b><img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo"></header>
  <div class="facts">
    <span class="mut">{{ t('document.billTo') }}</span><PaperParty :doc="doc" />
    <span class="mut gap">{{ t('document.invoiceWord') }}</span><span class="gap">{{ doc.number }}</span>
    <template v-if="doc.issued"><span class="mut">{{ t('document.issued') }}</span><span>{{ doc.issued }}</span></template>
    <template v-if="doc.due"><span class="mut">{{ t('document.due') }}</span><span>{{ doc.due }}</span></template>
    <template v-if="doc.po"><span class="mut">{{ t('document.poNumber') }}</span><span>{{ doc.po }}</span></template>
  </div>
  <div class="inset"><h1>{{ doc.details.bill_title || t('document.partInvoice') }}</h1><p v-if="doc.details.job">{{ doc.details.job }}</p><p v-if="agreed">{{ t('document.agreedFee', { amount: doc.money(agreed) }) }}</p></div>
  <div v-for="(s, i) in stages" :key="i" class="stage">
    <span class="mut">{{ s.stageTotal ? doc.money(s.stageTotal) : '' }}</span>
    <div><b>{{ s.title }}</b><span v-if="s.detail" class="pre mut detail">{{ s.detail }}</span><div v-if="s.stageTotal" class="track" role="img" :aria-label="t('document.stageDone', { percent: s.done })"><span><i :style="{ width: `${s.before}%` }"></i><i class="now" :style="{ width: `${s.now}%` }"></i></span><em>{{ s.done }} %</em></div></div>
    <b class="num">{{ s.amount }}</b>
  </div>
  <p v-if="agreed" class="inset key small"><span><i></i>{{ t('document.billedBefore', { amount: doc.money(before) }) }}</span><span><i class="now"></i>{{ t('document.thisInvoice') }}</span></p>
  <div class="inset"><PaperTotals :doc="doc" /><p v-if="doc.notes" class="notes pre">{{ doc.notes }}</p></div>
  <div class="bottom">
    <PaperSign :doc="doc" /><PaperPay :doc="doc" :size="72" />
    <div class="row ends small"><PaperBanks :doc="doc" /><p><span class="pre">{{ doc.from.address }}</span><template v-for="c in [doc.from.email, doc.from.phone, doc.from.website].filter(Boolean)" :key="c"><br>{{ c }}</template></p></div>
    <PaperFoot :doc="doc" />
  </div>
</template>
