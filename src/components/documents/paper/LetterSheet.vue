<script setup lang="ts">
/** A letter on the organisation's own paper. Editor, view page and shared link all use it. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ILetterhead } from '@/services/letterhead.service'
import PaperFrame from './PaperFrame.vue'
import PaperSeal from './PaperSeal.vue'
import LetterText from './designs/LetterText.vue'
import { LETTER_DESIGNS, designFont } from './designs'
import { asText, onColour } from './colour'
import { fitText, formatPaperDate, formatSealDate } from './model'

export type LetterDoc = Omit<ILetterhead, 'id' | 'name' | 'uses' | 'last_used_at' | 'created_at' | 'updated_at'>

const props = withDefaults(defineProps<{
  doc: LetterDoc
  stampColour?: string | null
  zoom?: number
  fit?: boolean
  grow?: boolean
  thumbnail?: boolean
}>(), { stampColour: null, zoom: 1, fit: false, grow: false, thumbnail: false })

const { t, locale } = useI18n()

const design = computed(() => ((LETTER_DESIGNS as readonly string[]).includes(props.doc.theme) ? props.doc.theme : 'classic'))
const accent = computed(() => props.doc.accent_color || '#0b3b2a')
const logo = computed(() => (props.doc.show_logo ? props.doc.logo_url ?? '' : ''))
const date = computed(() => (props.doc.show_date ? formatPaperDate(props.doc.date, locale.value) : ''))
const reference = computed(() => (props.doc.show_ref && props.doc.ref_number ? t('document.ourReference', { ref: props.doc.ref_number }) : ''))
const paragraphs = computed(() => (props.doc.body ?? '').split(/\n\s*\n/).filter(p => p.trim()))
const initials = computed(() => (props.doc.company ?? '').split(/\s+/).filter(w => /^\p{L}/u.test(w)).slice(0, 2).map(w => w.charAt(0).toUpperCase()).join(''))
const contacts = computed(() => [props.doc.email, props.doc.phone, props.doc.website].filter((c): c is string => !!c))
const recipient = computed(() => props.doc.details?.recipient ?? '')
const letterFacts = computed(() => [
  [t('document.date'), date.value],
  [t('document.ourRef'), props.doc.show_ref ? props.doc.ref_number : ''],
  [t('document.yourMessage'), formatPaperDate(props.doc.details?.your_message, locale.value)],
  [t('document.contact'), props.doc.details?.contact_person],
  [t('document.phone'), props.doc.phone],
].filter((r): r is [string, string] => !!r[1]))
const foot = (s: string | null) => (s ?? '').replace('{page}', '1').replace('{total}', '1')
const layout = computed(() => (design.value === 'proposal' || design.value === 'school' ? 'left' : props.doc.header_layout))

const SIZES: Record<string, [number, number]> = { A4: [794, 1123], Letter: [816, 1056], Legal: [816, 1344] }
const size = computed(() => {
  const [w, h] = SIZES[props.doc.paper_size] ?? SIZES.A4!
  return props.doc.orientation === 'landscape' ? { w: h, h: w } : { w, h }
})
const sealColour = computed(() => asText(props.doc.stamp_color || props.stampColour || '#5a5f66'))
</script>

<template>
  <PaperFrame
    :class="`letter-${design}`" :design="`letter sheet-letter-${design}`" :width="size.w" :height="size.h"
    :zoom="zoom" :fit="fit" :grow="grow" :thumbnail="thumbnail"
    :accent="accent" :accent-text="asText(accent)" :on-accent="onColour(accent)" :font="designFont(design, doc.font_family)"
    :watermark="doc.show_watermark ? doc.watermark ?? '' : ''" :watermark-colour="doc.watermark_color"
  >
    <img v-if="design === 'school' && logo" :src="logo" alt="" class="crest">
    <div v-if="design === 'modern'" class="panel">
      <img v-if="logo" :src="logo" alt="" class="logo">
      <div><p class="name">{{ doc.company }}</p><p v-if="doc.tagline">{{ doc.tagline }}</p></div>
      <p v-if="doc.address" class="pre">{{ doc.address }}</p>
      <p><template v-for="c in contacts" :key="c">{{ c }}<br></template></p>
    </div>
    <div v-if="design === 'modern'" class="page">
      <div class="meta"><span>{{ date }}</span><span>{{ reference }}</span></div>
      <p v-if="doc.salutation" class="salute">{{ doc.salutation }}</p>
      <h1 v-if="doc.subject">{{ doc.subject }}</h1>
      <div class="body" :class="{ numbered: doc.show_line_numbers }"><p v-for="(p, i) in paragraphs" :key="i">{{ p }}</p></div>
      <div class="close"><div><p>{{ doc.closing }}</p><img v-if="doc.signature_url" :src="doc.signature_url" alt=""><div v-else class="gap"></div><b>{{ doc.signer_name }}</b><br>{{ doc.signer_title }}</div><PaperSeal v-if="doc.stamp" :text="doc.stamp" :colour="sealColour" :who="doc.company ?? ''" :date="doc.show_date ? formatSealDate(doc.date, locale) : ''" /></div>
      <p v-if="doc.reg_number || doc.vat_number" class="regs"><span v-if="doc.reg_number">{{ t('letterheadView.doc.regNo') }} {{ doc.reg_number }}</span><span v-if="doc.vat_number">{{ t('letterheadView.doc.vat') }} {{ doc.vat_number }}</span></p>
      <div v-if="doc.show_footer" class="bottom"><div class="letter-foot"><span>{{ foot(doc.footer_left) }}</span><span>{{ foot(doc.footer_center) }}</span><span>{{ foot(doc.footer_right) }}</span></div></div>
    </div>
    <template v-else-if="design === 'monogram' || design === 'centred'">
      <div v-if="doc.show_top_bar" class="bar t"></div>
      <div v-if="doc.show_bottom_bar" class="bar b"></div>
      <template v-if="design === 'monogram'">
        <span class="initials" aria-hidden="true">{{ initials }}</span>
        <header><img v-if="logo" :src="logo" alt="" class="logo"><p class="name">{{ doc.company }}</p><p v-if="doc.tagline">{{ doc.tagline }}</p><p class="contact"><span class="pre">{{ doc.address }}</span><template v-for="c in contacts" :key="c"><br>{{ c }}</template></p></header>
        <div v-if="date || reference" class="meta"><span>{{ date }}</span><span>{{ reference }}</span></div>
        <LetterText :doc="doc" :stamp-colour="stampColour" />
      </template>
      <template v-else>
        <header class="center"><img v-if="logo" :src="logo" alt="" class="logo"><p class="name">{{ doc.company }}</p><p v-if="doc.tagline" class="tagline">{{ doc.tagline }}</p></header>
        <div class="measure"><p v-if="date || reference" class="center dated">{{ date }}<br v-if="date && reference">{{ reference }}</p><LetterText :doc="doc" :stamp-colour="stampColour" /></div>
      </template>
      <div class="bottom">
        <p v-if="design === 'centred'" class="center contact"><span class="pre">{{ doc.address }}</span><br v-if="doc.address && contacts.length">{{ contacts.join(', ') }}</p>
        <div v-if="doc.show_footer" class="letter-foot"><span>{{ foot(doc.footer_left) }}</span><span>{{ foot(doc.footer_center) }}</span><span>{{ foot(doc.footer_right) }}</span></div>
      </div>
    </template>
    <template v-else-if="design === 'spine' || design === 'ground' || design === 'window'">
      <div v-if="doc.show_top_bar" class="bar t"></div>
      <div v-if="doc.show_bottom_bar && design !== 'ground'" class="bar b"></div>
      <template v-if="design === 'spine'">
        <p class="spine" :style="{ fontSize: `${fitText(doc.company ?? '', size.h - 130, 70, 0.96)}px` }">{{ doc.company }}</p>
        <div class="row between top lead"><span>{{ date }}<br v-if="date && reference">{{ reference }}</span><img v-if="logo" :src="logo" alt="" class="logo"></div>
        <p v-if="recipient" class="pre recipient">{{ recipient }}</p>
        <LetterText :doc="doc" :stamp-colour="stampColour" />
        <div class="bottom"><div class="duo small"><p><span class="pre">{{ doc.address }}</span><template v-if="doc.tagline"><br>{{ doc.tagline }}</template></p><p><template v-for="c in contacts" :key="c">{{ c }}<br></template></p></div><div v-if="doc.show_footer" class="letter-foot"><span>{{ foot(doc.footer_left) }}</span><span>{{ foot(doc.footer_center) }}</span><span>{{ foot(doc.footer_right) }}</span></div></div>
      </template>
      <template v-else-if="design === 'ground'">
        <div class="row between top lead"><p class="pre recipient">{{ recipient }}</p><span class="right">{{ date }}<br v-if="date && reference">{{ reference }}</span></div>
        <LetterText :doc="doc" :stamp-colour="stampColour" />
        <div class="bottom land">
          <svg aria-hidden="true" viewBox="0 0 794 76" preserveAspectRatio="none"><path d="M0 76V44c90-26 170-34 262-14s150 26 250 4 190-34 282-10v52z" fill="var(--a)" /></svg>
          <div class="soil"><div class="row between end"><div class="row mid"><img v-if="logo" :src="logo" alt="" class="logo"><div><p class="name">{{ doc.company }}</p><p v-if="doc.tagline">{{ doc.tagline }}</p></div></div><p class="reach"><span class="pre">{{ doc.address }}</span><br v-if="doc.address && contacts.length">{{ contacts.join(', ') }}</p></div>
            <div v-if="doc.show_footer" class="letter-foot"><span>{{ foot(doc.footer_left) }}</span><span>{{ foot(doc.footer_center) }}</span><span>{{ foot(doc.footer_right) }}</span></div></div>
        </div>
      </template>
      <template v-else>
        <i v-for="y in [397, 561, 794]" :key="y" class="fold" :class="{ punch: y === 561 }" :style="{ top: `${y}px` }" aria-hidden="true"></i>
        <header class="row between mid"><div><p class="name">{{ doc.company }}</p><p v-if="doc.tagline">{{ doc.tagline }}</p></div><img v-if="logo" :src="logo" alt="" class="logo"></header>
        <div class="address"><p class="sender">{{ [doc.company, ...(doc.address ?? '').split('\n')].filter(Boolean).join(', ') }}</p><p class="pre">{{ recipient }}</p></div>
        <dl v-if="letterFacts.length" class="info"><div v-for="[k, v] in letterFacts" :key="k"><dt>{{ k }}</dt><dd>{{ v }}</dd></div></dl>
        <div class="text"><LetterText :doc="doc" :stamp-colour="stampColour" subject-first hide-regs /></div>
        <div class="bottom small-print"><p><b>{{ doc.company }}</b><br><span class="pre">{{ doc.address }}</span></p><p><template v-for="c in contacts" :key="c">{{ c }}<br></template></p><p v-if="doc.reg_number || doc.vat_number"><template v-if="doc.reg_number">{{ t('letterheadView.doc.regNo') }} {{ doc.reg_number }}<br></template><template v-if="doc.vat_number">{{ t('letterheadView.doc.vat') }} {{ doc.vat_number }}</template></p><p v-if="doc.show_footer"><template v-for="(f, i) in [doc.footer_left, doc.footer_center, doc.footer_right].filter(Boolean)" :key="i">{{ foot(f) }}<br></template></p></div>
      </template>
    </template>
    <template v-else>
      <div v-if="doc.show_top_bar && design !== 'bold' && design !== 'proposal'" class="bar t"></div>
      <div v-if="doc.show_bottom_bar" class="bar b"></div>
      <div v-if="design === 'proposal'" class="corner"><img v-if="logo" :src="logo" alt=""></div>
      <header :class="{ band: design === 'bold' }">
        <div class="head" :class="`layout-${layout}`">
          <div class="brand"><img v-if="logo && design !== 'proposal'" :src="logo" alt="" class="logo"><div><p class="name">{{ doc.company }}</p><p v-if="doc.tagline" class="small">{{ doc.tagline }}</p>
            <p v-if="design === 'school' || design === 'proposal'" class="small"><span class="pre">{{ doc.address }}</span><br>{{ contacts.join(', ') }}</p></div></div>
          <p v-if="design !== 'school' && design !== 'proposal'" class="contact"><span class="pre">{{ doc.address }}</span><template v-for="c in contacts" :key="c"><br>{{ c }}</template></p>
        </div>
      </header>
      <div v-if="design === 'school'" class="band-line"></div>
      <div v-else-if="doc.show_divider && !['bold', 'proposal', 'minimal'].includes(design)" class="divider"></div>
      <h1 v-if="design === 'proposal' && doc.subject">{{ doc.subject }}</h1>
      <div v-if="date || reference" class="meta"><span>{{ date }}</span><span>{{ reference }}</span></div>
      <h1 v-if="design === 'minimal' && doc.subject">{{ doc.subject }}</h1>
      <p v-if="doc.salutation" class="salute">{{ doc.salutation }}</p>
      <h1 v-if="doc.subject && !['proposal', 'minimal'].includes(design)">{{ doc.subject }}</h1>
      <div class="body" :class="{ numbered: doc.show_line_numbers }"><p v-for="(p, i) in paragraphs" :key="i">{{ p }}</p></div>
      <div class="close"><div><p>{{ doc.closing }}</p><img v-if="doc.signature_url" :src="doc.signature_url" alt=""><div v-else class="gap"></div><b>{{ doc.signer_name }}</b><br>{{ doc.signer_title }}</div><PaperSeal v-if="doc.stamp" :text="doc.stamp" :colour="sealColour" :who="doc.company ?? ''" :date="doc.show_date ? formatSealDate(doc.date, locale) : ''" /></div>
      <p v-if="doc.reg_number || doc.vat_number" class="regs"><span v-if="doc.reg_number">{{ t('letterheadView.doc.regNo') }} {{ doc.reg_number }}</span><span v-if="doc.vat_number">{{ t('letterheadView.doc.vat') }} {{ doc.vat_number }}</span></p>
      <div v-if="doc.show_footer" class="bottom"><div class="letter-foot"><span>{{ foot(doc.footer_left) }}</span><span>{{ foot(doc.footer_center) }}</span><span>{{ foot(doc.footer_right) }}</span></div></div>
    </template>
  </PaperFrame>
</template>
