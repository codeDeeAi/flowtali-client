<script setup lang="ts">
/** Every design, full page, to leaf through. */
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import InvoiceDocument from '@/components/invoice/InvoiceDocument.vue'
import ReceiptDocument from '@/components/receipt/ReceiptDocument.vue'
import LetterSheet from '@/components/documents/paper/LetterSheet.vue'
import { INVOICE_DESIGNS, LETTER_DESIGNS, RECEIPT_DESIGNS, type DocKind } from '@/components/documents/paper/designs'
import { sampleInvoice, sampleLetter, sampleReceipt } from '@/components/documents/paper/samples'

const { t } = useI18n()
const kind = ref<DocKind>('invoice')
const LIST = { invoice: INVOICE_DESIGNS, receipt: RECEIPT_DESIGNS, letterhead: LETTER_DESIGNS } as const
const kinds = computed(() => [
  { value: 'invoice' as const, label: t('home.papers.invoices.title') },
  { value: 'receipt' as const, label: t('home.papers.receipts.title') },
  { value: 'letterhead' as const, label: t('home.papers.letters.title') },
])
const rail = ref<HTMLElement | null>(null)
watch(kind, () => rail.value?.scrollTo({ left: 0 }))
const move = (dir: 1 | -1) => rail.value?.scrollBy({ left: dir * rail.value.clientWidth * 0.8, behavior: 'smooth' })
</script>

<template>
  <section class="px-3 sm:px-4 scroll-mt-4">
    <div class="desk rounded-3xl overflow-hidden py-16 lg:py-20">
      <div class="wrap">
        <h2 class="section-title">{{ t('home.gallery.title') }}</h2>
        <p class="mt-4 text-xl leading-normal max-w-[58ch] text-[var(--color-on-desk-muted)]">{{ t('home.gallery.text') }}</p>
        <div class="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div role="group" :aria-label="t('home.gallery.kind')" class="flex flex-wrap gap-2">
            <button v-for="k in kinds" :key="k.value" type="button" :aria-pressed="kind === k.value" :class="['on-desk', kind !== k.value && 'quiet']" @click="kind = k.value">{{ k.label }}</button>
          </div>
          <div class="hidden md:flex gap-2">
            <button type="button" class="on-desk quiet round" :aria-label="t('home.gallery.back')" @click="move(-1)"><Icon icon="lucide:arrow-left" class="w-5 h-5" /></button>
            <button type="button" class="on-desk quiet round" :aria-label="t('home.gallery.next')" @click="move(1)"><Icon icon="lucide:arrow-right" class="w-5 h-5" /></button>
          </div>
        </div>
      </div>
      <ul ref="rail" :key="kind" class="rail" tabindex="0" :aria-label="t('home.gallery.title')">
        <li v-for="d in LIST[kind]" :key="d">
          <div :class="['frame', (d === 'till' || d === 'tag') && 'narrow']" aria-hidden="true">
            <InvoiceDocument v-if="kind === 'invoice'" :doc="sampleInvoice(d)" fit thumbnail />
            <ReceiptDocument v-else-if="kind === 'receipt'" :form="sampleReceipt(d)" fit thumbnail />
            <LetterSheet v-else :doc="sampleLetter(d)" fit thumbnail />
          </div>
          <p class="mt-5 text-xl font-bold">{{ t(`designs.names.${d}`) }}</p>
          <p class="text-[var(--color-on-desk-muted)]">{{ t(`designs.for.${d}`) }}</p>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.round { width: 46px; padding: 0; }
.rail { --edge: max(24px, calc((100% - 1200px) / 2 + 24px)); margin-top: 36px; display: flex; align-items: flex-end; gap: 28px; overflow-x: auto; padding: 6px var(--edge) 10px; scroll-padding-inline: var(--edge); scroll-snap-type: x proximity; scrollbar-width: none; }
.rail::-webkit-scrollbar { display: none; }
.rail:focus-visible { outline: 2px solid #fff; outline-offset: -4px; }
.rail li { flex: 0 0 min(400px, 78vw); min-width: 0; scroll-snap-align: start; }
.narrow { width: 62%; }
</style>
