<script setup lang="ts">
/** Claim tag: one half stays on the job, the customer takes the other. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { fitText, type PaperDoc } from '../model'
import PaperQr from '../PaperQr.vue'
import PaperTotals from '../PaperTotals.vue'

const props = defineProps<{ doc: PaperDoc }>()
const { t } = useI18n()
const longest = computed(() => props.doc.from.name.split(/\s+/).reduce((a, b) => (b.length > a.length ? b : a), ''))
const ready = computed(() => props.doc.day(props.doc.details.ready_date, true))
</script>

<template>
  <div class="shape" aria-hidden="true"></div>
  <span class="hole" aria-hidden="true"></span>
  <div class="center shop"><img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo"><b class="name" :style="{ fontSize: `${fitText(longest, 228, 17, 0.61)}px` }">{{ doc.from.name }}</b><template v-if="doc.from.tagline"><br>{{ doc.from.tagline }}</template><br><span class="pre">{{ doc.from.address }}</span></div>
  <h1 :style="{ fontSize: `${fitText(doc.number, 228, 104, 0.46)}px` }">{{ doc.number }}</h1>
  <p v-if="doc.to.name !== '—'" class="center">{{ doc.to.name }}</p>
  <p v-if="ready" class="ready">{{ t('document.readyFrom') }}<br><b>{{ ready }}</b></p>
  <div class="work"><p v-for="(l, i) in doc.lines" :key="i" class="row between"><span>{{ l.title }}<template v-if="l.qty !== '1'"> × {{ l.qty }}</template></span><span class="num">{{ l.amount }}</span></p></div>
  <PaperTotals :doc="doc" />
  <p v-if="doc.notes" class="pre small">{{ doc.notes }}</p>
  <div class="customer"><div>{{ t('document.customerPart') }}<br><b class="again" :style="{ fontSize: `${fitText(doc.number, 136, 46, 0.46)}px` }">{{ doc.number }}</b><br>{{ doc.paidOn }}<template v-if="doc.from.phone"><br>{{ doc.from.phone }}</template></div><PaperQr :value="doc.number || '-'" :size="84" :label="`${t('document.receiptWord')} ${doc.number}`" /></div>
  <p v-if="doc.footer || doc.tag" class="small center">{{ [doc.footer, doc.tag ? t('document.generatedShort') : ''].filter(Boolean).join(', ') }}</p>
</template>
