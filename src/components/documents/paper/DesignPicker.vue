<script setup lang="ts">
/**
 * Choose how a document looks. A small grid sits in the editor's side panel;
 * "See them larger" opens every design next to a full-size sample.
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Dialog, DialogPanel, DialogTitle, TransitionRoot } from '@headlessui/vue'
import InvoiceDocument from '@/components/invoice/InvoiceDocument.vue'
import ReceiptDocument from '@/components/receipt/ReceiptDocument.vue'
import LetterSheet from './LetterSheet.vue'
import {
  ACCENT_SWATCHES, DEFAULT_ACCENT, DESIGN_COLOUR, INVOICE_DESIGNS, LETTER_DESIGNS, RECEIPT_DESIGNS, type DocKind,
} from './designs'
import { sampleInvoice, sampleLetter, sampleReceipt } from './samples'

const props = withDefaults(defineProps<{
  kind: DocKind
  design: string
  accent: string
  brandColours?: string[]
  /** Only the button that opens the large view. */
  compact?: boolean
}>(), { brandColours: () => [], compact: false })

const emit = defineEmits<{ 'update:design': [string]; 'update:accent': [string] }>()

const { t } = useI18n()
const open = ref(false)
const trying = ref(props.design)
/** Colour being tried in the large view; null shows each design in its own. */
const tryColour = ref<string | null>(null)

const designs = computed<readonly string[]>(() =>
  props.kind === 'receipt' ? RECEIPT_DESIGNS : props.kind === 'letterhead' ? LETTER_DESIGNS : INVOICE_DESIGNS)

const samples = computed(() =>
  Object.fromEntries(designs.value.map(d => [d, { invoice: sampleInvoice(d), receipt: sampleReceipt(d), letter: sampleLetter(d) }])))
const big = computed(() => ({
  invoice: sampleInvoice(trying.value, tryColour.value ?? undefined),
  receipt: sampleReceipt(trying.value, tryColour.value ?? undefined),
  letter: sampleLetter(trying.value, tryColour.value ?? undefined),
}))
const swatches = computed(() => [...new Set([...props.brandColours, ...ACCENT_SWATCHES])].slice(0, 12))

/** True until the person has chosen a colour of their own. */
const untouched = computed(() => {
  const a = props.accent.toLowerCase()
  return a === DEFAULT_ACCENT || Object.values(DESIGN_COLOUR).includes(a)
})

function pick(design: string) {
  emit('update:design', design)
  if (untouched.value) emit('update:accent', DESIGN_COLOUR[design] ?? DEFAULT_ACCENT)
}
function show() {
  trying.value = designs.value.includes(props.design) ? props.design : 'classic'
  tryColour.value = untouched.value ? null : props.accent
  open.value = true
}
function apply() {
  emit('update:design', trying.value)
  emit('update:accent', tryColour.value ?? DESIGN_COLOUR[trying.value] ?? DEFAULT_ACCENT)
  open.value = false
}
</script>

<template>
  <div>
    <button v-if="compact" type="button" class="on-desk" @click="show">{{ t('quickCreate.design') }}</button>
    <div v-else class="grid grid-cols-2 gap-3" role="group" :aria-label="t('designs.title')">
      <button
        v-for="d in designs" :key="d" type="button" class="thumb" :aria-pressed="design === d"
        @click="pick(d)"
      >
        <span class="thumb-view" aria-hidden="true">
          <span>
            <InvoiceDocument v-if="kind === 'invoice'" :doc="samples[d]!.invoice" fit thumbnail />
            <ReceiptDocument v-else-if="kind === 'receipt'" :form="samples[d]!.receipt" fit thumbnail />
            <LetterSheet v-else :doc="samples[d]!.letter" fit thumbnail />
          </span>
        </span>
        <span class="thumb-name">{{ t(`designs.names.${d}`) }}</span>
      </button>
    </div>
    <button v-if="!compact" type="button" class="btn-ghost w-full mt-3" @click="show">{{ t('designs.larger') }}</button>

    <TransitionRoot :show="open" as="template" enter="transition-opacity duration-200" enter-from="opacity-0" leave="transition-opacity duration-150" leave-to="opacity-0">
      <Dialog class="fixed inset-0 z-[300]" @close="open = false">
        <DialogPanel class="h-full overflow-y-auto bg-gray-100 lg:overflow-hidden lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section class="p-5 sm:p-8 lg:overflow-y-auto">
            <button type="button" class="min-h-11 font-semibold underline underline-offset-4" @click="open = false">{{ t('designs.back') }}</button>
            <DialogTitle class="mt-1 text-4xl font-extrabold tracking-tight text-gray-1000">{{ t('designs.title') }}</DialogTitle>
            <p class="mt-2 mb-6 max-w-[54ch] text-base text-gray-700">{{ t('designs.intro') }}</p>
            <div class="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-x-5 gap-y-7">
              <button v-for="d in designs" :key="d" type="button" class="thumb" :aria-pressed="trying === d" @click="trying = d">
                <span class="thumb-view large" aria-hidden="true"><span>
                  <InvoiceDocument v-if="kind === 'invoice'" :doc="samples[d]!.invoice" fit thumbnail />
                  <ReceiptDocument v-else-if="kind === 'receipt'" :form="samples[d]!.receipt" fit thumbnail />
                  <LetterSheet v-else :doc="samples[d]!.letter" fit thumbnail />
                </span></span>
                <span class="thumb-name text-lg">{{ t(`designs.names.${d}`) }}</span>
                <span class="block text-base text-gray-700">{{ t(`designs.for.${d}`) }}</span>
              </button>
            </div>
          </section>
          <section class="desk p-5 sm:p-8 flex flex-col gap-5 items-center lg:overflow-y-auto">
            <div class="w-full max-w-[560px] flex flex-wrap items-center justify-between gap-3">
              <span id="try-colour" class="font-semibold">{{ t('designs.colour') }}</span>
              <div role="group" aria-labelledby="try-colour" class="flex flex-wrap">
                <button v-for="c in swatches" :key="c" type="button" class="swatch" :aria-label="c" :aria-pressed="tryColour === c" @click="tryColour = tryColour === c ? null : c">
                  <span :style="{ background: c }"></span>
                </button>
              </div>
            </div>
            <div class="w-full grow" :class="trying === 'till' || trying === 'tag' ? 'max-w-[340px]' : trying === 'thanks' ? 'max-w-[440px]' : 'max-w-[560px]'">
              <Transition name="lay" mode="out-in">
                <div :key="trying">
                  <InvoiceDocument v-if="kind === 'invoice'" :doc="big.invoice" fit thumbnail />
                  <ReceiptDocument v-else-if="kind === 'receipt'" :form="big.receipt" fit thumbnail />
                  <LetterSheet v-else :doc="big.letter" fit thumbnail />
                </div>
              </Transition>
            </div>
            <button type="button" class="use sticky bottom-4 shrink-0" @click="apply">{{ t('designs.use', { name: t(`designs.names.${trying}`) }) }}</button>
          </section>
        </DialogPanel>
      </Dialog>
    </TransitionRoot>
  </div>
</template>

<style scoped>
.on-desk { min-height: 44px; padding: 0 16px; border-radius: var(--radius-full); background: #fff; color: var(--color-ink); font-size: 16px; font-weight: 700; transition: background-color 0.15s; }
.on-desk:hover { background: var(--color-slip); }
.thumb { display: block; width: 100%; text-align: left; color: var(--color-gray-1000); }
.thumb-view {
  display: flex; align-items: flex-start; justify-content: center; height: 150px; padding: 10px 10px 0; overflow: hidden;
  background: var(--color-gray-300); border-radius: var(--radius-sm); transition: background-color 0.15s;
}
.thumb-view.large { height: 258px; padding: 12px 12px 0; }
.thumb-view > span { display: block; width: 100%; pointer-events: none; }
.thumb:hover .thumb-view { background: var(--color-gray-500); }
.thumb[aria-pressed='true'] .thumb-view { outline: 3px solid var(--color-green-700); outline-offset: 2px; }
.thumb-name { display: block; margin-top: 8px; font-weight: 700; }
.swatch { width: 44px; height: 44px; padding: 8px; }
.swatch span { display: block; width: 28px; height: 28px; border-radius: 50%; border: 2px solid #fff; }
.swatch[aria-pressed='true'] span { outline: 2px solid #fff; outline-offset: 2px; }
.desk :focus-visible { outline-color: #fff; }
.use { width: 100%; max-width: 560px; min-height: 50px; border-radius: var(--radius-full); background: #15573f; color: #fff; box-shadow: 0 0 0 2px #fff; font-weight: 700; font-size: 17px; transition: background-color 0.15s; }
.use:hover { background: #1d6b4e; }
.lay-enter-active { transition: opacity 0.2s ease-out, transform 0.26s ease-out; }
.lay-leave-active { transition: opacity 0.08s; }
.lay-enter-from { opacity: 0.3; transform: translateY(-14px); }
.lay-leave-to { opacity: 0; }
</style>
