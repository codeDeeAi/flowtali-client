<script setup lang="ts">
/** The letter itself, from the greeting to the signature. The designs place it. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { asText } from '../colour'
import { formatSealDate } from '../model'
import type { LetterDoc } from '../LetterSheet.vue'
import PaperSeal from '../PaperSeal.vue'

const props = withDefaults(defineProps<{ doc: LetterDoc; stampColour?: string | null; subjectFirst?: boolean; hideRegs?: boolean }>(), { stampColour: null, subjectFirst: false, hideRegs: false })
const { t, locale } = useI18n()
const paragraphs = computed(() => (props.doc.body ?? '').split(/\n\s*\n/).filter(p => p.trim()))
const sealColour = computed(() => asText(props.doc.stamp_color || props.stampColour || '#5a5f66'))
</script>

<template>
  <h1 v-if="subjectFirst && doc.subject">{{ doc.subject }}</h1>
  <p v-if="doc.salutation" class="salute">{{ doc.salutation }}</p>
  <h1 v-if="!subjectFirst && doc.subject">{{ doc.subject }}</h1>
  <div class="body" :class="{ numbered: doc.show_line_numbers }"><p v-for="(p, i) in paragraphs" :key="i">{{ p }}</p></div>
  <div class="close">
    <div><p>{{ doc.closing }}</p><img v-if="doc.signature_url" :src="doc.signature_url" alt=""><div v-else class="gap"></div><b>{{ doc.signer_name }}</b><br>{{ doc.signer_title }}</div>
    <PaperSeal v-if="doc.stamp" :text="doc.stamp" :colour="sealColour" :who="doc.company ?? ''" :date="doc.show_date ? formatSealDate(doc.date, locale) : ''" />
  </div>
  <p v-if="!hideRegs && (doc.reg_number || doc.vat_number)" class="regs"><span v-if="doc.reg_number">{{ t('letterheadView.doc.regNo') }} {{ doc.reg_number }}</span><span v-if="doc.vat_number">{{ t('letterheadView.doc.vat') }} {{ doc.vat_number }}</span></p>
</template>
