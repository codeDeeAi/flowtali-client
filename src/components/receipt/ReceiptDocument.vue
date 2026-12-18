<script setup lang="ts">
/**
 * Single source of truth for how a receipt looks: the receipt counterpart of
 * InvoiceDocument. Binds to the editor's camelCase `form` shape (see
 * receiptToForm for saved receipts).
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ReceiptDocModel } from './receiptDocument'
import PaperSheet from '@/components/documents/paper/PaperSheet.vue'
import { receiptToPaper } from '@/components/documents/paper/model'

const props = withDefaults(defineProps<{
  form: ReceiptDocModel
  /** Colour of the org's saved stamp, when the stamp isn't a built-in one. */
  stampColor?: string | null
  zoom?: number
  fit?: boolean
  grow?: boolean
  thumbnail?: boolean
}>(), { stampColor: null, zoom: 1, fit: false, grow: false, thumbnail: false })

const { t, locale } = useI18n()
const paper = computed(() => receiptToPaper(props.form, (k, n) => t(k, n ?? {}), locale.value, props.stampColor))
</script>

<template>
  <PaperSheet :doc="paper" :zoom="zoom" :fit="fit" :grow="grow" :thumbnail="thumbnail" />
</template>
