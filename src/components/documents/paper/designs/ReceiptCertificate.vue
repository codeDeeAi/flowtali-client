<script setup lang="ts">
/** Certificate: an engraved border and a seal, for payments that matter. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { fitText, type PaperDoc } from '../model'
import { amountInWords } from '../words'

const props = defineProps<{ doc: PaperDoc }>()
const { t, locale } = useI18n()

const W = 746, H = 512
const wave = (y: number, length: number, turns: number, shift: number) => {
  let d = ''
  for (let x = 0; x <= length; x += 4) d += `${x ? 'L' : 'M'}${x} ${(y + Math.sin(x / length * Math.PI * 2 * turns + shift) * 6).toFixed(1)}`
  return d
}
const border = [0, 1.05, 2.1, 3.14, 4.19, 5.24].flatMap(a => [
  { d: wave(10, W, 22, a), at: '' }, { d: wave(H - 10, W, 22, a), at: '' },
  { d: wave(10, H, 15, a), at: 'translate(20 0) rotate(90)' }, { d: wave(10, H, 15, a), at: `translate(${W} 0) rotate(90)` },
])
const scallop = Array.from({ length: 48 }, (_, i) => {
  const r = i % 2 ? 42 : 47, a = i / 48 * Math.PI * 2
  return `${i ? 'L' : 'M'}${(48 + r * Math.cos(a)).toFixed(1)} ${(48 + r * Math.sin(a)).toFixed(1)}`
}).join('') + 'z'

const words = computed(() => amountInWords(props.doc.receivedValue, props.doc.currency, locale.value))
const being = computed(() => props.doc.lines.map(l => l.title).filter(s => s !== '—').join(', '))
const payer = computed(() => [props.doc.to.name, props.doc.to.company].filter(Boolean).join(', '))
const sealWords = computed(() => {
  const s = props.doc.seal?.text.toLowerCase() ?? ''
  return (s.charAt(0).toUpperCase() + s.slice(1)).split(' ')
})
const small = computed(() => [
  ...props.doc.sums.map(s => `${s.label} ${s.value}`),
  ...(props.doc.receivedValue !== props.doc.totalValue ? [`${t('document.total')} ${props.doc.total}`] : []),
  ...(props.doc.balanceValue > 0 ? [`${t('document.stillToPay')} ${props.doc.balance}`] : []),
].join(', '))
</script>

<template>
  <svg class="engraving" aria-hidden="true" :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none" fill="none" stroke="currentColor">
    <path v-for="(p, i) in border" :key="i" :d="p.d" :transform="p.at || undefined" vector-effect="non-scaling-stroke" /><path d="M28 28h690v456H28z" vector-effect="non-scaling-stroke" />
  </svg>
  <img v-if="doc.from.logo" :src="doc.from.logo" alt="" class="logo">
  <b class="name">{{ doc.from.name }}</b>
  <h1>{{ doc.balanceValue > 0 ? t('document.certificatePart') : t('document.certificateFull') }}</h1>
  <i18n-t :keypath="being ? 'document.certify' : 'document.certifyPlain'" tag="p" scope="global" class="certify">
    <template #date>{{ doc.paidOn }}</template><template #name><b>{{ payer }}</b></template><template #for><i>{{ being }}</i></template>
  </i18n-t>
  <p class="amount" :style="{ fontSize: `${fitText(doc.received, 540, 48, 0.55)}px` }">{{ doc.received }}</p>
  <p>{{ words }}</p>
  <p v-if="small" class="small">{{ small }}</p>
  <p v-if="doc.notes" class="small pre">{{ doc.notes }}</p>
  <div class="feet" :class="{ sealed: doc.seal }">
    <div><span class="over">{{ doc.number }}<template v-if="doc.method">, {{ doc.method }}</template><template v-if="doc.reference">, {{ doc.reference }}</template></span><span class="under">{{ t('document.certificateNumber') }}</span></div>
    <svg v-if="doc.seal" role="img" :aria-label="doc.seal.text" width="96" height="96" viewBox="0 0 96 96">
      <path :d="scallop" fill="var(--a)" /><circle cx="48" cy="48" r="34" fill="none" stroke="var(--on)" stroke-width="1.5" />
      <text v-for="(w, i) in sealWords" :key="i" x="48" :y="48 + (i - (sealWords.length - 1) / 2) * 19 + 6" text-anchor="middle" :font-size="Math.min(21, Math.round(104 / Math.max(...sealWords.map(s => s.length), 1)))" font-weight="700" fill="var(--on)">{{ w }}</text>
    </svg>
    <div><span class="over"><img v-if="doc.signature" :src="doc.signature" alt=""></span><span class="under">{{ t('document.forCompany', { name: doc.from.name }) }}</span></div>
  </div>
  <p v-if="doc.footer || doc.tag" class="small foot-line">{{ [doc.footer, doc.tag ? t('document.generatedShort') : ''].filter(Boolean).join(', ') }}</p>
</template>
