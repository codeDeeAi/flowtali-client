<script setup lang="ts">
/** Four kinds of paper, shown with the documents people will really send. */
import { useI18n } from 'vue-i18n'
import InvoiceDocument from '@/components/invoice/InvoiceDocument.vue'
import ReceiptDocument from '@/components/receipt/ReceiptDocument.vue'
import LetterSheet from '@/components/documents/paper/LetterSheet.vue'
import { sampleInvoice, sampleLetter, sampleReceipt } from '@/components/documents/paper/samples'

const { t } = useI18n()
</script>

<template>
  <div class="grid gap-5 lg:grid-cols-5">
    <article class="card desk lg:col-span-3">
      <div class="words"><h3>{{ t('home.papers.invoices.title') }}</h3><p>{{ t('home.papers.invoices.text') }}</p></div>
      <div class="pile" aria-hidden="true">
        <div class="paper" style="width: 56%; left: 40%; top: 34px; rotate: 4deg"><InvoiceDocument :doc="sampleInvoice('bold')" fit thumbnail /></div>
        <div class="paper" style="width: 58%; left: 4%; top: 0; rotate: -2deg"><InvoiceDocument :doc="sampleInvoice('modern')" fit thumbnail /></div>
      </div>
    </article>

    <article class="card bg-[#c9f0d6] text-[var(--color-ink)] lg:col-span-2">
      <div class="words"><h3>{{ t('home.papers.receipts.title') }}</h3><p>{{ t('home.papers.receipts.text') }}</p></div>
      <div class="pile" aria-hidden="true">
        <div class="paper" style="width: 78%; left: 34%; top: 70px; rotate: 3deg"><ReceiptDocument :form="sampleReceipt('book')" fit thumbnail /></div>
        <div style="position: absolute; width: 46%; left: 7%; top: 0; rotate: -3deg"><ReceiptDocument :form="sampleReceipt('till')" fit thumbnail /></div>
      </div>
    </article>

    <article class="card bg-bg-200 lg:col-span-2">
      <div class="words"><h3>{{ t('home.papers.letters.title') }}</h3><p>{{ t('home.papers.letters.text') }}</p></div>
      <div class="pile" aria-hidden="true">
        <div class="paper" style="width: 72%; left: 14%; top: 0; rotate: -1.5deg"><LetterSheet :doc="sampleLetter('school')" fit thumbnail /></div>
      </div>
    </article>

    <article class="card bg-[#15573f] text-white lg:col-span-3">
      <div class="words"><h3>{{ t('home.papers.projects.title') }}</h3><p>{{ t('home.papers.projects.text') }}</p></div>
      <div class="pile" aria-hidden="true">
        <div class="paper" style="width: 34%; left: 12%; top: 0; rotate: -5deg"><InvoiceDocument :doc="sampleInvoice('executive')" fit thumbnail /></div>
        <div class="paper" style="width: 34%; left: 34%; top: 10px; rotate: 2deg"><InvoiceDocument :doc="sampleInvoice('minimal')" fit thumbnail /></div>
        <div class="paper" style="width: 34%; left: 56%; top: 4px; rotate: 6deg"><LetterSheet :doc="sampleLetter('proposal')" fit thumbnail /></div>
        <div class="folder">
          <p class="text-xl font-extrabold tracking-tight">{{ t('home.papers.projects.name') }}</p>
          <div class="mt-4 h-4 rounded-full bg-[#e6ece9] overflow-hidden"><div class="h-full w-3/5 rounded-full bg-[#00c853]" /></div>
          <p class="mt-2.5">{{ t('home.papers.projects.received') }}</p>
        </div>
      </div>
    </article>
  </div>
</template>

<style scoped>
.card { position: relative; overflow: hidden; border-radius: var(--radius-xl); height: 500px; display: flex; flex-direction: column; }
.words { padding: 28px 28px 0; max-width: 500px; }
.words h3 { font-size: 30px; line-height: 1.1; letter-spacing: -0.03em; font-weight: 800; }
.words p { margin-top: 8px; font-size: 17px; line-height: 1.5; }
.pile { position: relative; flex: 1; margin-top: 26px; }
.paper { position: absolute; box-shadow: 0 10px 30px -14px rgb(0 0 0 / 0.5); }
.folder { position: absolute; inset: 176px 28px 0; padding: 24px 24px 0; background: #fff; color: var(--color-ink); border-radius: 0 16px 0 0; }
.folder::before { content: ''; position: absolute; left: 0; bottom: 100%; width: 150px; height: 26px; background: inherit; border-radius: 12px 12px 0 0; }
</style>
