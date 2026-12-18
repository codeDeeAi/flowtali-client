<script setup lang="ts">
/** Ticket: the receipt that also gets you through the door. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { fitText, type PaperDoc } from '../model'
import PaperQr from '../PaperQr.vue'
import PaperTotals from '../PaperTotals.vue'

const props = defineProps<{ doc: PaperDoc }>()
const { t } = useI18n()
const d = computed(() => props.doc.details)
const title = computed(() => d.value.event || props.doc.lines[0]?.title || '')
const people = computed(() => props.doc.lines.reduce((s, l) => s + l.count, 0))
const facts = computed(() => [
  [t('document.date'), props.doc.day(d.value.event_date)], [t('document.startsAt'), d.value.event_time], [t('document.meetAt'), d.value.event_place],
].filter((f): f is [string, string] => !!f[1]))
</script>

<template>
  <div class="show">
    <div class="row between mid"><span class="row mid host"><img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo"><b>{{ doc.from.name }}</b></span><span v-if="people > 0 && Number.isInteger(people)" class="admit">{{ t('document.admit', { n: people }) }}</span></div>
    <h1 :style="{ fontSize: `${fitText(title, 780, 68, 0.42)}px` }">{{ title }}</h1>
    <div class="facts"><span v-for="[k, v] in facts" :key="k">{{ k }}<br><b>{{ v }}</b></span></div>
  </div>
  <div class="stub">
    <div class="row between top"><span><b>{{ t('document.receiptWord') }} {{ doc.number }}</b><br>{{ doc.paidOn }}<template v-if="doc.method"><br>{{ doc.method }}</template><template v-if="doc.to.name !== '—'"><br>{{ doc.to.name }}</template></span><PaperQr :value="doc.number || '-'" :size="58" :label="`${t('document.receiptWord')} ${doc.number}`" /></div>
    <div><p v-for="(l, i) in doc.lines" :key="i" class="row between item"><span>{{ l.title }}<template v-if="l.qty !== '1'">, {{ t('document.qtyAtRate', { qty: l.qty, rate: l.rate }) }}</template></span><span class="num">{{ l.amount }}</span></p><PaperTotals :doc="doc" /></div>
    <p v-if="doc.notes || doc.footer || doc.tag" class="pre tiny">{{ [doc.notes, doc.footer, doc.tag ? t('document.generatedShort') : ''].filter(Boolean).join('\n') }}</p>
  </div>
</template>
