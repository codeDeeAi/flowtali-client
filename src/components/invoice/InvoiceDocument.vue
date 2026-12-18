<script setup lang="ts">
/**
 * Single source of truth for how an invoice looks. The editor preview, the
 * owner view page, the public shared link and print/PDF all render through it.
 * The designs themselves live in components/documents/paper.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { IInvoice } from '@/services/invoice.service'
import PaperSheet from '@/components/documents/paper/PaperSheet.vue'
import { invoiceToPaper } from '@/components/documents/paper/model'

const props = withDefaults(defineProps<{
  doc: IInvoice
  /** Fixed zoom factor. Ignored when `fit` is set. */
  zoom?: number
  /** Scale the sheet down to whatever width the container gives us. */
  fit?: boolean
  grow?: boolean
  thumbnail?: boolean
}>(), { zoom: 1, fit: false, grow: false, thumbnail: false })

const { t, locale } = useI18n()
const paper = computed(() => invoiceToPaper(props.doc, (k, n) => t(k, n ?? {}), locale.value))
</script>

<template>
  <PaperSheet :doc="paper" :zoom="zoom" :fit="fit" :grow="grow" :thumbnail="thumbnail" />
</template>
